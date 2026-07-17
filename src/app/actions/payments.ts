"use server";

import { db } from "@/lib/db";
import { getCurrentUser } from "./authActions";
import { revalidatePath } from "next/cache";

/**
 * Generate 6-Digit OTP for customer mobile verification
 */
export async function generateOTP(phone: string) {
  try {
    const cleanPhone = phone.trim();
    if (!cleanPhone) throw new Error("Mobile number is required");

    // Generate random 6-digit OTP
    let code = Math.floor(100000 + Math.random() * 900000).toString();

    // Support mock OTP through environment variable / default configuration
    const envMockOtp = process.env.MOCK_OTP || "123456";
    if (process.env.NODE_ENV !== "production" || envMockOtp) {
      code = envMockOtp;
    }

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes expiration

    // Delete older active OTPs for this phone to prevent collisions
    await db.oTPVerification.deleteMany({
      where: { phone: cleanPhone, verified: false },
    });

    const otp = await db.oTPVerification.create({
      data: {
        phone: cleanPhone,
        code,
        expiresAt,
        attempts: 0,
      },
    });

    console.log(`[OTP DISPATCH SIMULATOR] Sent OTP code [${code}] to +91 ${cleanPhone}. (Will expire in 5m)`);

    return { 
      success: true, 
      otpId: otp.id, 
      expiresInSeconds: 300,
      // Expose code in development mode for easier validation
      mockCode: process.env.NODE_ENV !== "production" ? code : undefined 
    };
  } catch (err: any) {
    console.error("[generateOTP] Error:", err);
    return { success: false, error: err.message || "Failed to dispatch OTP" };
  }
}

/**
 * Verify OTP Code
 */
export async function verifyOTP(phone: string, code: string) {
  try {
    const cleanPhone = phone.trim();
    const cleanCode = code.trim();

    if (!cleanPhone || !cleanCode) throw new Error("Mobile number and OTP code are required");

    const record = await db.oTPVerification.findFirst({
      where: { phone: cleanPhone, verified: false },
      orderBy: { createdAt: "desc" },
    });

    if (!record) {
      throw new Error("No active OTP request found. Please request a new code.");
    }

    // Expiry check
    if (new Date() > record.expiresAt) {
      throw new Error("OTP has expired. Please request a new code.");
    }

    // Maximum attempts check
    if (record.attempts >= 3) {
      throw new Error("Maximum attempts exceeded. Please request a new code.");
    }

    // Increment attempts
    await db.oTPVerification.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });

    if (record.code !== cleanCode) {
      throw new Error("Invalid OTP code. Please try again.");
    }

    // Mark as verified
    await db.oTPVerification.update({
      where: { id: record.id },
      data: { verified: true },
    });

    return { success: true };
  } catch (err: any) {
    console.error("[verifyOTP] Error:", err);
    return { success: false, error: err.message || "OTP verification failed" };
  }
}

/**
 * Create Payment record in DB
 */
export async function createPaymentRecord(data: {
  orderId: string;
  amount: number;
  method: string;
  gateway?: string;
  customerId?: string;
}) {
  try {
    const payment = await db.payment.create({
      data: {
        orderId: data.orderId,
        amount: data.amount,
        method: data.method,
        gateway: data.gateway || "RAZORPAY",
        status: "PENDING",
        customerId: data.customerId || null,
        refundStatus: "NONE",
      },
    });

    await db.paymentTransaction.create({
      data: {
        paymentId: payment.id,
        action: "CREATED",
        status: "PENDING",
        payload: JSON.stringify({ message: "Initial payment order created", data }),
      },
    });

    return { success: true, paymentId: payment.id };
  } catch (err: any) {
    console.error("[createPaymentRecord] Error:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Complete and update Payment Status in DB
 */
export async function updatePaymentStatus(data: {
  paymentId: string;
  status: string;
  transactionId?: string;
  payload?: any;
}) {
  try {
    const payment = await db.payment.findUnique({
      where: { id: data.paymentId },
      include: { order: true },
    });

    if (!payment) throw new Error("Payment record not found");

    const updated = await db.payment.update({
      where: { id: data.paymentId },
      data: {
        status: data.status,
        transactionId: data.transactionId || payment.transactionId,
        completedAt: data.status === "SUCCESS" ? new Date() : null,
      },
    });

    // Log the transaction history
    await db.paymentTransaction.create({
      data: {
        paymentId: payment.id,
        action: data.status === "SUCCESS" ? "CALLBACK_RECEIVED" : "FAILED",
        status: data.status,
        payload: JSON.stringify(data.payload || { message: `Payment state updated to ${data.status}` }),
      },
    });

    if (data.status === "SUCCESS") {
      // 1. Update Order billing details
      await db.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: "SUCCESS",
          status: "ACCEPTED", // Auto accept to Kitchen
          paymentId: updated.id,
          transactionId: data.transactionId || null,
        },
      });

      // 2. Generate Invoice db entry if not exists
      const invoiceNumber = `INV-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
      await db.invoice.upsert({
        where: { orderId: payment.orderId },
        update: {},
        create: {
          orderId: payment.orderId,
          invoiceNumber,
        },
      });

      console.log(`[INVOICE DISPATCHER] Success invoice [${invoiceNumber}] generated for order #${payment.orderId.slice(0, 8).toUpperCase()}`);
    } else if (data.status === "FAILED" || data.status === "CANCELLED") {
      await db.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: "FAILED",
        },
      });
    }

    revalidatePath("/admin/payments");
    revalidatePath("/admin/orders");
    return { success: true };
  } catch (err: any) {
    console.error("[updatePaymentStatus] Error:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Request refund for manual admin check
 */
export async function requestRefund(paymentId: string, amount: number, notes?: string) {
  try {
    const user = await getCurrentUser();
    if (!user || !["SUPER_ADMIN", "MANAGER"].includes(user.role.toUpperCase())) {
      throw new Error("Unauthorized: Admin privilege required");
    }

    const payment = await db.payment.findUnique({ where: { id: paymentId } });
    if (!payment) throw new Error("Payment record not found");

    await db.payment.update({
      where: { id: paymentId },
      data: {
        refundStatus: "REQUESTED",
        refundAmount: amount,
        adminNotes: notes || "Customer initiated refund",
      },
    });

    await db.paymentTransaction.create({
      data: {
        paymentId,
        action: "REFUND_INITIATED",
        status: "REQUESTED",
        payload: JSON.stringify({ requestedBy: user.email, amount, notes }),
      },
    });

    revalidatePath("/admin/payments");
    return { success: true };
  } catch (err: any) {
    console.error("[requestRefund] Error:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Approve and process refund status
 */
export async function approveRefund(paymentId: string, notes?: string) {
  try {
    const user = await getCurrentUser();
    if (!user || !["SUPER_ADMIN", "MANAGER"].includes(user.role.toUpperCase())) {
      throw new Error("Unauthorized: Admin privilege required");
    }

    const payment = await db.payment.findUnique({ 
      where: { id: paymentId },
      include: { order: true }
    });
    if (!payment) throw new Error("Payment record not found");

    const refundAmount = payment.refundAmount || payment.amount;

    await db.payment.update({
      where: { id: paymentId },
      data: {
        status: "REFUNDED",
        refundStatus: "COMPLETED",
        adminNotes: notes ? `${payment.adminNotes || ""}\nApproved: ${notes}` : payment.adminNotes,
        completedAt: new Date(),
      },
    });

    // Mark order status
    await db.order.update({
      where: { id: payment.orderId },
      data: {
        status: "CANCELLED",
        paymentStatus: "FAILED", // Refund updates order state to cancelled/failed
      },
    });

    await db.paymentTransaction.create({
      data: {
        paymentId,
        action: "REFUND_COMPLETED",
        status: "COMPLETED",
        payload: JSON.stringify({ approvedBy: user.email, amount: refundAmount, notes }),
      },
    });

    console.log(`[REFUND ENGINE] Successfully processed refund of INR ${refundAmount} for Payment ID ${paymentId}`);

    revalidatePath("/admin/payments");
    revalidatePath("/admin/orders");
    return { success: true };
  } catch (err: any) {
    console.error("[approveRefund] Error:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Create a new coupon
 */
export async function createCoupon(data: {
  code: string;
  type: string;
  value: number;
  minOrderValue?: number;
  usageLimit?: number;
  isOneTime?: boolean;
  expiresAt: string;
}) {
  try {
    const user = await getCurrentUser();
    if (!user || !["SUPER_ADMIN", "MANAGER"].includes(user.role.toUpperCase())) {
      throw new Error("Unauthorized");
    }

    const expiresAtDate = new Date(data.expiresAt);

    await db.coupon.create({
      data: {
        code: data.code.toUpperCase().trim(),
        type: data.type,
        value: data.value,
        minOrderValue: data.minOrderValue || 0,
        usageLimit: data.usageLimit || 9999,
        isOneTime: data.isOneTime ?? true,
        expiresAt: expiresAtDate,
        isActive: true,
      },
    });

    revalidatePath("/admin/payments");
    return { success: true };
  } catch (err: any) {
    console.error("[createCoupon] Error:", err);
    return { success: false, error: err.message || "Failed to create coupon" };
  }
}

/**
 * Toggle Coupon Active state
 */
export async function toggleCouponActive(id: string, active: boolean) {
  try {
    const user = await getCurrentUser();
    if (!user || !["SUPER_ADMIN", "MANAGER"].includes(user.role.toUpperCase())) {
      throw new Error("Unauthorized");
    }

    await db.coupon.update({
      where: { id },
      data: { isActive: active },
    });

    revalidatePath("/admin/payments");
    return { success: true };
  } catch (err: any) {
    console.error("[toggleCouponActive] Error:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Delete a coupon
 */
export async function deleteCoupon(id: string) {
  try {
    const user = await getCurrentUser();
    if (!user || !["SUPER_ADMIN", "MANAGER"].includes(user.role.toUpperCase())) {
      throw new Error("Unauthorized");
    }

    await db.coupon.delete({ where: { id } });

    revalidatePath("/admin/payments");
    return { success: true };
  } catch (err: any) {
    console.error("[deleteCoupon] Error:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Fetch list of all coupons
 */
export async function getAllCoupons() {
  try {
    return await db.coupon.findMany({
      orderBy: { createdAt: "desc" },
    });
  } catch (err) {
    console.error("[getAllCoupons] Error:", err);
    return [];
  }
}

/**
 * Get payment stats for admin dashboard
 */
export async function getPaymentStats() {
  try {
    const user = await getCurrentUser();
    if (!user || !["SUPER_ADMIN", "MANAGER"].includes(user.role.toUpperCase())) {
      return null;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [payments, allPayments] = await Promise.all([
      db.payment.findMany({
        where: {
          createdAt: { gte: today },
        },
      }),
      db.payment.findMany({
        include: { order: true },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    // Financial calculations
    const todaySuccess = payments.filter((p) => p.status === "SUCCESS");
    const todayRevenue = todaySuccess.reduce((sum, p) => sum + p.amount, 0);

    const pendingPayments = allPayments.filter((p) => p.status === "PENDING").length;
    const failedPayments = allPayments.filter((p) => p.status === "FAILED").length;
    const completedRefunds = allPayments.filter((p) => p.refundStatus === "COMPLETED").length;

    const allSuccess = allPayments.filter((p) => p.status === "SUCCESS");
    const totalSuccessCount = allSuccess.length;
    const totalSuccessRevenue = allSuccess.reduce((sum, p) => sum + p.amount, 0);
    const avgOrderValue = totalSuccessCount > 0 ? totalSuccessRevenue / totalSuccessCount : 0;

    // Payment methods distribution
    const methodCounts: Record<string, number> = {};
    allSuccess.forEach((p) => {
      methodCounts[p.method] = (methodCounts[p.method] || 0) + p.amount;
    });

    const methodDistribution = Object.keys(methodCounts).map((key) => ({
      method: key,
      value: methodCounts[key],
    }));

    // Simple revenue trend by date
    const dailyRevenueMap: Record<string, number> = {};
    allSuccess.forEach((p) => {
      const dateStr = p.createdAt.toLocaleDateString([], { month: "short", day: "numeric" });
      dailyRevenueMap[dateStr] = (dailyRevenueMap[dateStr] || 0) + p.amount;
    });

    const revenueTrend = Object.keys(dailyRevenueMap)
      .map((date) => ({ date, amount: dailyRevenueMap[date] }))
      .reverse()
      .slice(0, 7); // Last 7 days with sales

    return {
      todayRevenue,
      pendingPayments,
      failedPayments,
      completedRefunds,
      avgOrderValue,
      methodDistribution,
      revenueTrend,
      allPayments,
    };
  } catch (err) {
    console.error("[getPaymentStats] Error:", err);
    return null;
  }
}
