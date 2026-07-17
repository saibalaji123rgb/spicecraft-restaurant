"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { sendOrderUpdateNotification, sendOrderFeedbackRequest } from "@/lib/notifications";

export async function createOrder(
  customerDetails: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    address: string;
    city: string;
    zipCode: string;
    paymentMethod: string;
    userId?: string;
    deliveryInstructions?: string;
    couponCode?: string;
    discountAmount?: number;
    deliveryFee?: number;
    taxAmount?: number;
    tableNumber?: number;
    paymentId?: string;
    transactionId?: string;
    paymentStatus?: string;
  },
  items: {
    productId: string;
    quantity: number;
    price: number;
  }[]
) {
  try {
    if (items.length === 0) {
      throw new Error("Cart is empty");
    }

    // Calculate total order cost
    const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const deliveryFee = customerDetails.deliveryFee ?? 50;
    const taxAmount = customerDetails.taxAmount ?? (subtotal * 0.05);
    const discountAmount = customerDetails.discountAmount ?? 0;
    const total = subtotal + deliveryFee + taxAmount - discountAmount;

    // Run in Prisma transaction to ensure order, items are created, and inventory is reduced
    const order = await db.$transaction(async (tx) => {
      // 1. Create the order
      const newOrder = await tx.order.create({
        data: {
          customerName: customerDetails.customerName,
          customerEmail: customerDetails.customerEmail,
          customerPhone: customerDetails.customerPhone,
          address: customerDetails.address,
          city: customerDetails.city,
          zipCode: customerDetails.zipCode,
          paymentMethod: customerDetails.paymentMethod,
          userId: customerDetails.userId || null,
          deliveryInstructions: customerDetails.deliveryInstructions || null,
          couponCode: customerDetails.couponCode || null,
          discountAmount,
          deliveryFee,
          taxAmount,
          tableNumber: customerDetails.tableNumber || null,
          paymentId: customerDetails.paymentId || null,
          transactionId: customerDetails.transactionId || null,
          paymentStatus: customerDetails.paymentStatus || "PENDING",
          total: parseFloat(total.toFixed(2)),
          status: "PENDING",
        },
      });

      // 2. Create the order items
      await tx.orderItem.createMany({
        data: items.map((item) => ({
          orderId: newOrder.id,
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
        })),
      });

      // 3. Automatically decrement stocks of ingredients mapped in Recipes
      for (const item of items) {
        const recipes = await tx.recipe.findMany({
          where: { productId: item.productId },
          include: { ingredient: true },
        });

        for (const recipe of recipes) {
          const qtyUsed = recipe.quantityNeeded * item.quantity;
          if (recipe.ingredient.stock < qtyUsed) {
            throw new Error(`We are short on ingredients: not enough "${recipe.ingredient.name}" in stock for "${item.productId}".`);
          }

          await tx.ingredient.update({
            where: { id: recipe.ingredientId },
            data: { stock: { decrement: qtyUsed } },
          });
        }
      }

      return newOrder;
    });

    // Send initial order confirmation email & WhatsApp
    const orderWithItems = await db.order.findUnique({
      where: { id: order.id },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });
    if (orderWithItems) {
      sendOrderUpdateNotification(orderWithItems).catch((err) => {
        console.error("[createOrder] Failed to send notification asynchronously:", err);
      });
    }

    revalidatePath("/admin/orders");
    return { success: true, orderId: order.id };
  } catch (error: any) {
    console.error("Error creating order:", error);
    return { success: false, error: error.message || "Failed to process order" };
  }
}

export async function getOrders(filters?: { status?: string; search?: string }) {
  try {
    const where: any = {};

    if (filters?.status && filters.status !== "all") {
      where.status = filters.status;
    }

    if (filters?.search) {
      where.OR = [
        { customerName: { contains: filters.search } },
        { customerEmail: { contains: filters.search } },
        { id: { contains: filters.search } },
      ];
    }

    return await db.order.findMany({
      where,
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    return [];
  }
}

export async function getOrderById(id: string) {
  try {
    return await db.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });
  } catch (error) {
    console.error("Error fetching order by ID:", error);
    return null;
  }
}

export async function updateOrderStatus(orderId: string, status: string) {
  try {
    const existingOrder = await db.order.findUnique({
      where: { id: orderId },
      select: { status: true },
    });

    if (existingOrder && existingOrder.status === status) {
      console.log(`[Order Status] Order status is already '${status}' for ID: ${orderId}. Skipping update and notification.`);
      const order = await db.order.findUnique({
        where: { id: orderId },
        include: {
          items: {
            include: {
              product: true,
            },
          },
        },
      });
      if (!order) {
        throw new Error("Order not found");
      }
      return { success: true, order };
    }

    const order = await db.order.update({
      where: { id: orderId },
      data: { status },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    // Send status update email & WhatsApp notifications asynchronously
    sendOrderUpdateNotification(order).catch((err) => {
      console.error("[updateOrderStatus] Failed to send notification asynchronously:", err);
    });

    // Send a feedback review email if the order status is DELIVERED
    if (status.toUpperCase() === "DELIVERED") {
      sendOrderFeedbackRequest(order).catch((err) => {
        console.error("[updateOrderStatus] Failed to send feedback request asynchronously:", err);
      });
    }

    revalidatePath("/admin/orders");
    revalidatePath(`/checkout/success/${orderId}`);
    return { success: true, order };
  } catch (error) {
    console.error("Error updating order status:", error);
    return { success: false, error: "Failed to update order status" };
  }
}

export async function getAdminStats() {
  try {
    const orders = await db.order.findMany({
      include: {
        items: {
          include: {
            product: {
              include: {
                category: true,
              },
            },
          },
        },
      },
    });

    const activeOrders = orders.filter((o) => o.status !== "CANCELLED");
    
    // Calculate basic metrics
    const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
    const totalOrdersCount = orders.length;
    const averageOrderValue = activeOrders.length > 0 ? totalRevenue / activeOrders.length : 0;
    
    const uniqueEmails = new Set(orders.map((o) => o.customerEmail.toLowerCase()));
    const activeCustomersCount = uniqueEmails.size;

    // Last 7 days revenue trends
    const revenueByDay: Record<string, number> = {};
    const ordersByDay: Record<string, number> = {};
    
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      revenueByDay[key] = 0;
      ordersByDay[key] = 0;
    }

    orders.forEach((order) => {
      if (order.status === "CANCELLED") return;
      const key = new Date(order.createdAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      if (revenueByDay[key] !== undefined) {
        revenueByDay[key] += order.total;
        ordersByDay[key] += 1;
      }
    });

    const trendData = Object.keys(revenueByDay).map((date) => ({
      date,
      revenue: parseFloat(revenueByDay[date].toFixed(2)),
      orders: ordersByDay[date],
    }));

    // Category Sales breakdown
    const categorySalesMap: Record<string, { value: number; count: number }> = {};
    const productSalesMap: Record<string, { name: string; category: string; count: number; revenue: number; image: string }> = {};
    
    orders.forEach((order) => {
      if (order.status === "CANCELLED") return;
      order.items.forEach((item) => {
        // Category breakdown
        if (item.product?.category) {
          const catName = item.product.category.name;
          if (!categorySalesMap[catName]) {
            categorySalesMap[catName] = { value: 0, count: 0 };
          }
          categorySalesMap[catName].value += item.price * item.quantity;
          categorySalesMap[catName].count += item.quantity;
        }

        // Product sales breakdown
        if (item.product) {
          const prodId = item.productId;
          if (!productSalesMap[prodId]) {
            productSalesMap[prodId] = {
              name: item.product.name,
              category: item.product.category?.name || "Uncategorized",
              count: 0,
              revenue: 0,
              image: item.product.image,
            };
          }
          productSalesMap[prodId].count += item.quantity;
          productSalesMap[prodId].revenue += item.price * item.quantity;
        }
      });
    });

    const categoryData = Object.keys(categorySalesMap).map((name) => ({
      name,
      value: parseFloat(categorySalesMap[name].value.toFixed(2)),
      count: categorySalesMap[name].count,
    }));

    const popularProducts = Object.values(productSalesMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      kpis: {
        totalRevenue: parseFloat(totalRevenue.toFixed(2)),
        totalOrders: totalOrdersCount,
        averageOrderValue: parseFloat(averageOrderValue.toFixed(2)),
        activeCustomers: activeCustomersCount,
      },
      charts: {
        trend: trendData,
        category: categoryData,
        popular: popularProducts,
      },
    };
  } catch (error) {
    console.error("Error computing admin stats:", error);
    return {
      kpis: { totalRevenue: 0, totalOrders: 0, averageOrderValue: 0, activeCustomers: 0 },
      charts: { trend: [], category: [], popular: [] },
    };
  }
}

/**
 * Apply and validate coupon codes
 */
export async function applyCoupon(code: string, orderValue: number) {
  try {
    const coupon = await db.coupon.findFirst({
      where: {
        code: code.toUpperCase(),
        isActive: true,
      },
    });

    if (!coupon) {
      return { success: false, error: "Invalid coupon code" };
    }

    if (coupon.expiresAt < new Date()) {
      return { success: false, error: "Coupon has expired" };
    }

    if (orderValue < coupon.minOrderValue) {
      return {
        success: false,
        error: `Minimum order value of ₹${coupon.minOrderValue} is required for this coupon`,
      };
    }

    let discountAmount = 0;
    if (coupon.type === "PERCENT") {
      discountAmount = orderValue * (coupon.value / 100);
    } else {
      discountAmount = coupon.value;
    }

    return {
      success: true,
      discountAmount: parseFloat(discountAmount.toFixed(2)),
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
    };
  } catch (err: any) {
    console.error("[applyCoupon] Error:", err);
    return { success: false, error: "Failed to validate coupon" };
  }
}

