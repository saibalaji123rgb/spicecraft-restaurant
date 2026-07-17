"use server";

import { db } from "@/lib/db";
import { getCurrentUser } from "./authActions";
import { hashPassword } from "@/lib/auth";
import { revalidatePath } from "next/cache";

/**
 * Update user account settings
 */
export async function updateProfile(data: { name: string; phone?: string; newPassword?: string }) {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error("Unauthorized");

    const updateData: any = {
      name: data.name,
      phone: data.phone || null,
    };

    if (data.newPassword && data.newPassword.trim()) {
      const { hash, salt } = hashPassword(data.newPassword);
      updateData.passwordHash = hash;
      updateData.salt = salt;
    }

    const updated = await db.user.update({
      where: { id: user.id },
      data: updateData,
    });

    return { success: true, user: { id: updated.id, name: updated.name, email: updated.email } };
  } catch (err: any) {
    console.error("[updateProfile] Error:", err);
    return { success: false, error: err.message || "Failed to update profile settings" };
  }
}

/**
 * Get customer orders history
 */
export async function getCustomerOrders() {
  try {
    const user = await getCurrentUser();
    if (!user) return [];

    return await db.order.findMany({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  } catch (err) {
    console.error("[getCustomerOrders] Error:", err);
    return [];
  }
}

/**
 * Toggle Favorite status of a product
 */
export async function toggleFavorite(productId: string) {
  try {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: "Please log in first" };

    const existing = await db.favorite.findFirst({
      where: { userId: user.id, productId },
    });

    if (existing) {
      await db.favorite.delete({ where: { id: existing.id } });
      return { success: true, favorited: false };
    } else {
      await db.favorite.create({
        data: { userId: user.id, productId },
      });
      return { success: true, favorited: true };
    }
  } catch (err: any) {
    console.error("[toggleFavorite] Error:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Check if a product is favorited by the current user
 */
export async function isProductFavorited(productId: string): Promise<boolean> {
  try {
    const user = await getCurrentUser();
    if (!user) return false;

    const fav = await db.favorite.findFirst({
      where: { userId: user.id, productId },
    });
    return !!fav;
  } catch {
    return false;
  }
}

/**
 * Get customer favorite products
 */
export async function getCustomerFavorites() {
  try {
    const user = await getCurrentUser();
    if (!user) return [];

    const favorites = await db.favorite.findMany({
      where: { userId: user.id },
      include: {
        product: {
          include: {
            category: true,
          },
        },
      },
    });

    return favorites.map((f) => f.product);
  } catch (err) {
    console.error("[getCustomerFavorites] Error:", err);
    return [];
  }
}

/**
 * Toggle Wishlist status of a product
 */
export async function toggleWishlist(productId: string) {
  try {
    const user = await getCurrentUser();
    if (!user) return { success: false, error: "Please log in first" };

    const existing = await db.wishlistItem.findFirst({
      where: { userId: user.id, productId },
    });

    if (existing) {
      await db.wishlistItem.delete({ where: { id: existing.id } });
      return { success: true, wishlisted: false };
    } else {
      await db.wishlistItem.create({
        data: { userId: user.id, productId },
      });
      return { success: true, wishlisted: true };
    }
  } catch (err: any) {
    console.error("[toggleWishlist] Error:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Get customer wishlist products
 */
export async function getCustomerWishlist() {
  try {
    const user = await getCurrentUser();
    if (!user) return [];

    const wishlist = await db.wishlistItem.findMany({
      where: { userId: user.id },
      include: {
        product: {
          include: {
            category: true,
          },
        },
      },
    });

    return wishlist.map((w) => w.product);
  } catch (err) {
    console.error("[getCustomerWishlist] Error:", err);
    return [];
  }
}

/**
 * Add product to recently viewed list
 */
export async function recordRecentlyViewed(productId: string) {
  try {
    const user = await getCurrentUser();
    if (!user) return;

    // Delete if already viewed, to push it to top (LIFO order)
    const existing = await db.recentlyViewed.findFirst({
      where: { userId: user.id, productId },
    });
    if (existing) {
      await db.recentlyViewed.delete({ where: { id: existing.id } });
    }

    await db.recentlyViewed.create({
      data: { userId: user.id, productId },
    });

    // Keep only last 10 entries to optimize db size
    const views = await db.recentlyViewed.findMany({
      where: { userId: user.id },
      orderBy: { viewedAt: "desc" },
      select: { id: true },
    });

    if (views.length > 10) {
      const idsToDelete = views.slice(10).map((v) => v.id);
      await db.recentlyViewed.deleteMany({
        where: { id: { in: idsToDelete } },
      });
    }
  } catch (err) {
    console.error("[recordRecentlyViewed] Error:", err);
  }
}

/**
 * Get customer recently viewed foods
 */
export async function getRecentlyViewedFoods() {
  try {
    const user = await getCurrentUser();
    if (!user) return [];

    const views = await db.recentlyViewed.findMany({
      where: { userId: user.id },
      include: {
        product: {
          include: {
            category: true,
          },
        },
      },
      orderBy: { viewedAt: "desc" },
    });

    return views.map((v) => v.product);
  } catch (err) {
    console.error("[getRecentlyViewedFoods] Error:", err);
    return [];
  }
}

/**
 * Submit customer review with rating & mock image attachments
 */
export async function submitProductReview(data: {
  productId: string;
  rating: number;
  comment: string;
  images?: string;
}) {
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error("Please log in to submit a review");

    const review = await db.review.create({
      data: {
        productId: data.productId,
        userId: user.id,
        userName: user.name,
        rating: data.rating,
        comment: data.comment,
        images: data.images || null,
      },
    });

    // Update product overall rating in background
    const allReviews = await db.review.findMany({
      where: { productId: data.productId },
      select: { rating: true },
    });

    const averageRating =
      allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;

    await db.product.update({
      where: { id: data.productId },
      data: { rating: averageRating },
    });

    revalidatePath("/menu");
    return { success: true, review };
  } catch (err: any) {
    console.error("[submitProductReview] Error:", err);
    return { success: false, error: err.message || "Failed to submit review" };
  }
}

/**
 * Get reviews for a specific product
 */
export async function getProductReviews(productId: string) {
  try {
    return await db.review.findMany({
      where: { productId },
      orderBy: { createdAt: "desc" },
    });
  } catch (err) {
    console.error("[getProductReviews] Error:", err);
    return [];
  }
}
