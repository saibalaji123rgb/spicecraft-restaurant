"use server";

import { db } from "@/lib/db";
import { getCurrentUser } from "./authActions";
import { revalidatePath } from "next/cache";

/**
 * Fetch all inventory ingredients and recipes
 */
export async function getInventory() {
  try {
    const user = await getCurrentUser();
    if (!user || !["SUPER_ADMIN", "MANAGER"].includes(user.role.toUpperCase())) {
      throw new Error("Unauthorized access");
    }

    const ingredients = await db.ingredient.findMany({
      orderBy: { name: "asc" },
    });

    const recipes = await db.recipe.findMany({
      include: {
        product: true,
        ingredient: true,
      },
    });

    return { ingredients, recipes };
  } catch (err: any) {
    console.error("[getInventory] Error:", err);
    return { ingredients: [], recipes: [] };
  }
}

/**
 * Restock an ingredient
 */
export async function restockIngredient(id: string, quantity: number) {
  try {
    const user = await getCurrentUser();
    if (!user || !["SUPER_ADMIN", "MANAGER"].includes(user.role.toUpperCase())) {
      return { success: false, error: "Unauthorized access" };
    }

    const ingredient = await db.ingredient.update({
      where: { id },
      data: {
        stock: { increment: quantity },
      },
    });

    revalidatePath("/admin/inventory");
    return { success: true, ingredient };
  } catch (err: any) {
    console.error("[restockIngredient] Error:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Update low stock alert threshold limit
 */
export async function updateLowStockThreshold(id: string, limit: number) {
  try {
    const user = await getCurrentUser();
    if (!user || !["SUPER_ADMIN", "MANAGER"].includes(user.role.toUpperCase())) {
      return { success: false, error: "Unauthorized access" };
    }

    const ingredient = await db.ingredient.update({
      where: { id },
      data: {
        lowStockAlertAt: limit,
      },
    });

    revalidatePath("/admin/inventory");
    return { success: true, ingredient };
  } catch (err: any) {
    console.error("[updateLowStockThreshold] Error:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Map a new recipe ingredient requirement
 */
export async function addRecipeMapping(productId: string, ingredientId: string, quantityNeeded: number) {
  try {
    const user = await getCurrentUser();
    if (!user || !["SUPER_ADMIN", "MANAGER"].includes(user.role.toUpperCase())) {
      return { success: false, error: "Unauthorized access" };
    }

    const recipe = await db.recipe.create({
      data: {
        productId,
        ingredientId,
        quantityNeeded,
      },
    });

    revalidatePath("/admin/inventory");
    return { success: true, recipe };
  } catch (err: any) {
    console.error("[addRecipeMapping] Error:", err);
    return { success: false, error: err.message };
  }
}
