"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function getCategories() {
  try {
    return await db.category.findMany({
      orderBy: { name: "asc" },
    });
  } catch (error) {
    console.error("Error fetching categories:", error);
    return [];
  }
}

export async function getProducts(filters?: {
  categoryId?: string;
  search?: string;
  dietary?: string[];
  minPrice?: number;
  maxPrice?: number;
  onlyAvailable?: boolean;
}) {
  try {
    const where: any = {};

    if (filters?.categoryId && filters.categoryId !== "all") {
      where.categoryId = filters.categoryId;
    }

    if (filters?.onlyAvailable) {
      where.isAvailable = true;
    }

    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search } },
        { description: { contains: filters.search } },
      ];
    }

    const products = await db.product.findMany({
      where,
      include: {
        category: true,
      },
      orderBy: { createdAt: "desc" },
    });

    // Client-side filtering for dietary restrictions (e.g., must match all selected dietary tags)
    // and price range if provided
    let filtered = products;

    if (filters?.dietary && filters.dietary.length > 0) {
      filtered = filtered.filter((product) => {
        const prodDietary = product.dietary
          .split(",")
          .map((d) => d.trim().toLowerCase())
          .filter(Boolean);
        return filters.dietary!.every((d) => prodDietary.includes(d.toLowerCase()));
      });
    }

    if (filters?.minPrice !== undefined) {
      filtered = filtered.filter((p) => p.price >= filters.minPrice!);
    }

    if (filters?.maxPrice !== undefined) {
      filtered = filtered.filter((p) => p.price <= filters.maxPrice!);
    }

    return filtered;
  } catch (error) {
    console.error("Error fetching products:", error);
    return [];
  }
}

export async function getProductById(id: string) {
  try {
    return await db.product.findUnique({
      where: { id },
      include: { category: true },
    });
  } catch (error) {
    console.error("Error fetching product by ID:", error);
    return null;
  }
}

export async function upsertProduct(data: {
  id?: string;
  name: string;
  description: string;
  price: number;
  image: string;
  rating: number;
  prepTime: number;
  dietary: string;
  isAvailable: boolean;
  isFeatured: boolean;
  categoryId: string;
}) {
  try {
    let product;
    if (data.id) {
      product = await db.product.update({
        where: { id: data.id },
        data: {
          name: data.name,
          description: data.description,
          price: data.price,
          image: data.image,
          rating: data.rating,
          prepTime: data.prepTime,
          dietary: data.dietary,
          isAvailable: data.isAvailable,
          isFeatured: data.isFeatured,
          categoryId: data.categoryId,
        },
      });
    } else {
      product = await db.product.create({
        data: {
          name: data.name,
          description: data.description,
          price: data.price,
          image: data.image,
          rating: data.rating || 5.0,
          prepTime: data.prepTime,
          dietary: data.dietary,
          isAvailable: data.isAvailable,
          isFeatured: data.isFeatured,
          categoryId: data.categoryId,
        },
      });
    }

    revalidatePath("/menu");
    revalidatePath("/");
    revalidatePath("/admin/menu");
    return { success: true, product };
  } catch (error) {
    console.error("Error upserting product:", error);
    return { success: false, error: "Failed to save product" };
  }
}

export async function deleteProduct(id: string) {
  try {
    await db.product.delete({
      where: { id },
    });
    revalidatePath("/menu");
    revalidatePath("/");
    revalidatePath("/admin/menu");
    return { success: true };
  } catch (error) {
    console.error("Error deleting product:", error);
    return { success: false, error: "Failed to delete product" };
  }
}
