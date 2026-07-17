import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { updatePaymentStatus } from "@/app/actions/payments";
import crypto from "crypto";

/**
 * Handle Razorpay signature callback/webhook verification
 */
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const payload = JSON.parse(rawBody);

    const signature = req.headers.get("x-razorpay-signature");
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "spicecraft_secret";

    // Signature Verification (only if webhookSecret is configured/simulated)
    if (signature) {
      const expectedSignature = crypto
        .createHmac("sha256", webhookSecret)
        .update(rawBody)
        .digest("hex");

      if (signature !== expectedSignature) {
        console.warn("[webhook] Signature verification failed!");
        return NextResponse.json({ error: "Invalid signature verification" }, { status: 400 });
      }
    }

    const { event, payload: eventPayload } = payload;

    // Process event types
    if (event === "payment.captured") {
      const paymentData = eventPayload.payment.entity;
      const orderId = paymentData.notes?.order_id;
      const transactionId = paymentData.id;

      // Find the payment record associated with this order
      const payment = await db.payment.findFirst({
        where: { orderId, status: "PENDING" },
      });

      if (payment) {
        await updatePaymentStatus({
          paymentId: payment.id,
          status: "SUCCESS",
          transactionId,
          payload: paymentData,
        });
      }
    } else if (event === "payment.failed") {
      const paymentData = eventPayload.payment.entity;
      const orderId = paymentData.notes?.order_id;
      const transactionId = paymentData.id;

      const payment = await db.payment.findFirst({
        where: { orderId, status: "PENDING" },
      });

      if (payment) {
        await updatePaymentStatus({
          paymentId: payment.id,
          status: "FAILED",
          transactionId,
          payload: paymentData,
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (err: any) {
    console.error("[webhook] Error processing callback:", err);
    return NextResponse.json({ error: err.message || "Failed to process webhook" }, { status: 500 });
  }
}
