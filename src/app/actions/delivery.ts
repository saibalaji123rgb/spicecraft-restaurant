"use server";

import { db } from "@/lib/db";
import { getCurrentUser } from "./authActions";
import { revalidatePath } from "next/cache";

/**
 * Get orders available for delivery partners (either assigned to them, or READY to be claimed)
 */
export async function getDeliveryOrders() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "DELIVERY_PARTNER") {
      throw new Error("Unauthorized access");
    }

    const assigned = await db.order.findMany({
      where: {
        deliveryPartnerId: user.id,
        status: { in: ["READY", "OUT_FOR_DELIVERY", "DELIVERED"] },
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const unassigned = await db.order.findMany({
      where: {
        status: "READY",
        deliveryPartnerId: null,
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return { assigned, unassigned };
  } catch (err: any) {
    console.error("[getDeliveryOrders] Error:", err);
    return { assigned: [], unassigned: [] };
  }
}

/**
 * Claim a ready order for delivery
 */
export async function claimOrder(orderId: string) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "DELIVERY_PARTNER") {
      return { success: false, error: "Unauthorized access" };
    }

    const order = await db.order.update({
      where: { id: orderId, status: "READY" },
      data: {
        deliveryPartnerId: user.id,
      },
    });

    revalidatePath("/admin/delivery");
    revalidatePath(`/checkout/success/${orderId}`);
    return { success: true, order };
  } catch (err: any) {
    console.error("[claimOrder] Error:", err);
    return { success: false, error: err.message || "Failed to claim order" };
  }
}

/**
 * Update delivery status (e.g. to OUT_FOR_DELIVERY or DELIVERED)
 */
export async function updateDeliveryStatus(orderId: string, status: string) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "DELIVERY_PARTNER") {
      return { success: false, error: "Unauthorized access" };
    }

    const { updateOrderStatus } = await import("./orders");
    const res = await updateOrderStatus(orderId, status);

    revalidatePath("/admin/delivery");
    revalidatePath(`/checkout/success/${orderId}`);
    return res;
  } catch (err: any) {
    console.error("[updateDeliveryStatus] Error:", err);
    return { success: false, error: err.message };
  }
}
