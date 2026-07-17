// Email and SMS/WhatsApp notifications via modular emailService
import { emailService } from "./emailService";
import { generateInvoicePdf } from "./pdfGenerator";

// Helper to get user-friendly status updates
function getStatusDisplay(status: string) {
  switch (status.toUpperCase()) {
    case "PENDING":
      return {
        title: "Order Confirmed",
        emoji: "🧾",
        desc: "Your order has been confirmed by SpiceCraft and is being prepared by our kitchen.",
        color: "#f97316",
        bgColor: "#fff7ed",
      };
    case "PREPARING":
      return {
        title: "Preparing",
        emoji: "👨‍🍳",
        desc: "Our kitchen staff is actively preparing your fresh gourmet selections.",
        color: "#d97706",
        bgColor: "#fffbeb",
      };
    case "OUT_FOR_DELIVERY":
      return {
        title: "Out for Delivery",
        emoji: "🚴",
        desc: "Your order is on the way! Our delivery agent is en route to your location.",
        color: "#2563eb",
        bgColor: "#eff6ff",
      };
    case "DELIVERED":
      return {
        title: "Delivered",
        emoji: "✅",
        desc: "Your order has been successfully delivered. Enjoy your meal with SpiceCraft!",
        color: "#059669",
        bgColor: "#ecfdf5",
      };
    case "CANCELLED":
      return {
        title: "Cancelled",
        emoji: "❌",
        desc: "Your order has been cancelled. If you did not request this, please contact support.",
        color: "#dc2626",
        bgColor: "#fef2f2",
      };
    default:
      return {
        title: "Order Status Update",
        emoji: "📦",
        desc: `Your order status has been updated to: ${status}`,
        color: "#475569",
        bgColor: "#f8fafc",
      };
  }
}

export async function sendOrderUpdateNotification(order: any) {
  const statusMeta = getStatusDisplay(order.status);
  const orderUrl = `http://localhost:3000/checkout/success/${order.id}`;

  // 1. Calculate ETA: Max product prepTime + 20 minutes transit
  const maxPrepTime = order.items?.reduce((max: number, item: any) => {
    const prep = item.product?.prepTime ?? 15;
    return prep > max ? prep : max;
  }, 15) ?? 15;
  const totalEta = maxPrepTime + 20;

  const showEta = ["PENDING", "PREPARING", "OUT_FOR_DELIVERY"].includes(order.status.toUpperCase());
  const etaHtml = showEta 
    ? `
      <!-- ETA Card -->
      <div style="background-color: #f8fafc; border: 1px dashed #cbd5e1; padding: 16px; border-radius: 12px; margin-bottom: 25px; text-align: center;">
        <span style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 0.8px; display: block; margin-bottom: 4px;">🕒 Estimated Delivery Time</span>
        <span style="font-size: 22px; font-weight: 900; color: #f97316; display: block; margin-bottom: 4px;">${totalEta} Minutes</span>
        <span style="font-size: 11px; color: #94a3b8; display: block;">Prep: ${maxPrepTime} mins | Delivery: 20 mins</span>
      </div>
      `
    : "";

  // 2. Compile Items List Text
  const itemsTextList = order.items
    .map((item: any) => `${item.quantity} × ${item.product.name} (₹${item.price})`)
    .join("\n");

  const itemsHtmlList = order.items
    .map(
      (item: any) => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 12px 0; font-size: 14px; color: #334155;">
          <strong>${item.product.name}</strong><br/>
          <span style="font-size: 12px; color: #64748b;">Qty: ${item.quantity}</span>
        </td>
        <td style="padding: 12px 0; text-align: right; font-size: 14px; font-weight: bold; color: #0f172a;">
          ₹${(item.price * item.quantity).toFixed(0)}
        </td>
      </tr>`
    )
    .join("");

  // ----------------------------------------------------
  // EMAIL DISPATCH
  // ----------------------------------------------------
  const emailSubject = `SpiceCraft Order #${order.id.slice(0, 8)}: ${statusMeta.title}`;
  const emailHtml = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 0; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff; overflow: hidden;">
      <!-- Top Banner -->
      <div style="background: linear-gradient(135deg, #f97316, #ea580c); padding: 30px 25px; text-align: center;">
        <h1 style="color: #ffffff; margin: 0; font-size: 28px; letter-spacing: -0.5px;">🍛 SpiceCraft</h1>
        <p style="font-size: 12px; color: rgba(255,255,255,0.85); text-transform: uppercase; letter-spacing: 2px; margin-top: 6px;">Premium Gourmet Kitchen</p>
      </div>

      <div style="padding: 25px;">
        <!-- Status Badge -->
        <div style="background-color: ${statusMeta.bgColor}; border-left: 4px solid ${statusMeta.color}; padding: 18px; border-radius: 8px; margin-bottom: 25px;">
          <h2 style="color: ${statusMeta.color}; margin: 0 0 6px 0; font-size: 18px;">${statusMeta.emoji} ${statusMeta.title}</h2>
          <p style="margin: 0; font-size: 14px; color: #334155; line-height: 1.6;">${statusMeta.desc}</p>
        </div>

        ${etaHtml}

        <!-- Order ID Pill -->
        <div style="text-align: center; margin-bottom: 25px;">
          <span style="background-color: #f1f5f9; color: #475569; padding: 6px 16px; border-radius: 20px; font-size: 12px; font-weight: 600; letter-spacing: 0.5px;">
            Order ID: #${order.id.slice(0, 8).toUpperCase()}
          </span>
        </div>

        <!-- Customer Summary -->
        <div style="margin-bottom: 25px; background: #f8fafc; padding: 16px; border-radius: 10px;">
          <h3 style="font-size: 13px; text-transform: uppercase; color: #94a3b8; margin: 0 0 12px 0; letter-spacing: 1px;">📍 Delivery Details</h3>
          <p style="margin: 0 0 5px 0; font-size: 14px; color: #334155;"><strong>Name:</strong> ${order.customerName}</p>
          <p style="margin: 0 0 5px 0; font-size: 14px; color: #334155;"><strong>Address:</strong> ${order.address}, ${order.city} - ${order.zipCode}</p>
          <p style="margin: 0; font-size: 14px; color: #334155;"><strong>Phone:</strong> ${order.customerPhone}</p>
        </div>

        <!-- Items Ordered -->
        <div style="margin-bottom: 25px;">
          <h3 style="font-size: 13px; text-transform: uppercase; color: #94a3b8; margin: 0 0 12px 0; letter-spacing: 1px;">🛒 Items Ordered</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tbody>
              ${itemsHtmlList}
              <!-- Grand Total -->
              <tr>
                <td style="padding: 18px 0 5px 0; font-size: 16px; font-weight: bold; color: #0f172a;">Grand Total</td>
                <td style="padding: 18px 0 5px 0; text-align: right; font-size: 20px; font-weight: 900; color: #f97316;">₹${order.total.toFixed(0)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Live Tracking CTA -->
        <div style="text-align: center; margin: 30px 0 15px 0;">
          <a href="${orderUrl}" style="background: linear-gradient(135deg, #f97316, #ea580c); color: #ffffff; padding: 14px 30px; border-radius: 10px; text-decoration: none; font-weight: bold; font-size: 14px; display: inline-block; box-shadow: 0 4px 12px -2px rgba(249,115,22,0.35); letter-spacing: 0.3px;">
            🔍 Track Your Order Live
          </a>
        </div>
      </div>

      <!-- Footer Info -->
      <div style="background: #f8fafc; text-align: center; padding: 18px 25px; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
        <p style="margin: 0;">You received this email because you ordered from SpiceCraft.</p>
        <p style="margin: 5px 0 0 0;">© 2026 SpiceCraft Gourmet Deliveries. All Rights Reserved.</p>
      </div>
    </div>
  `;

  const emailText = 
    `Hello ${order.customerName},\n\n` +
    `${statusMeta.emoji} Status: ${statusMeta.title.toUpperCase()}\n` +
    `${statusMeta.desc}\n` +
    (showEta ? `Estimated Delivery: ${totalEta} Minutes\n` : "") + "\n" +
    `--- Items Ordered ---\n` +
    `${itemsTextList}\n\n` +
    `Grand Total: ₹${order.total.toFixed(0)}\n` +
    `Track live: ${orderUrl}`;

  // Generate invoice PDF attachment if status is PENDING
  const attachments: any[] = [];
  if (order.status.toUpperCase() === "PENDING") {
    try {
      const pdfBuffer = await generateInvoicePdf(order);
      attachments.push({
        filename: `invoice-${order.id.slice(0, 8).toUpperCase()}.pdf`,
        content: pdfBuffer,
      });
      console.log(`[Notification Manager] Generated PDF invoice attachment for order ${order.id}`);
    } catch (pdfErr) {
      console.error("[Notification Manager] Failed to generate PDF invoice attachment:", pdfErr);
    }
  }

  await emailService.sendEmail({
    to: order.customerEmail,
    subject: emailSubject,
    html: emailHtml,
    text: emailText,
    attachments: attachments.length > 0 ? attachments : undefined,
  });

  // ----------------------------------------------------
  // WHATSAPP DISPATCH (Twilio API / Simulated HTTP)
  // ----------------------------------------------------
  const whatsappBody = 
    `*SpiceCraft Order Status Update*\n\n` +
    `Dear *${order.customerName}*,\n\n` +
    `Your order status has been updated to: *${order.status.replace(/_/g, " ")}*.\n\n` +
    `_${statusMeta.desc}_\n` +
    (showEta ? `_Estimated Delivery Time: ${totalEta} mins_\n` : "") + "\n" +
    `*Order Details:*\n` +
    `${itemsTextList}\n\n` +
    `*Total amount paid:* ₹${order.total.toFixed(0)}\n\n` +
    `Track your order status live at:\n${orderUrl}`;

  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_FROM_WHATSAPP || "whatsapp:+14155238886";
  
  // Clean phone string to ensure format e.g. whatsapp:+919876543210
  let formattedPhone = order.customerPhone.replace(/\s+/g, "").replace(/-/g, "");
  if (!formattedPhone.startsWith("+")) {
    formattedPhone = `+91${formattedPhone}`;
  }
  const whatsappTo = `whatsapp:${formattedPhone}`;

  if (twilioSid && twilioToken) {
    try {
      const basicAuth = Buffer.from(`${twilioSid}:${twilioToken}`).toString("base64");
      const url = `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`;

      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Basic ${basicAuth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          From: twilioFrom,
          To: whatsappTo,
          Body: whatsappBody,
        }).toString(),
      });

      if (response.ok) {
        console.log(`[Notification Manager] Real Twilio WhatsApp message dispatched to ${whatsappTo}`);
      } else {
        const responseText = await response.text();
        console.error(`[Notification Manager] Real Twilio API error:`, responseText);
      }
    } catch (err) {
      console.error("[Notification Manager] Real Twilio WhatsApp dispatch failed:", err);
    }
  } else {
    // Development fallback simulation logger
    console.log("\n" + "=".repeat(60));
    console.log(`💬 [MOCK WHATSAPP DISPATCH] TO: ${whatsappTo}`);
    console.log(`FROM: ${twilioFrom}`);
    console.log("-".repeat(60));
    console.log(whatsappBody);
    console.log("=" + "=".repeat(59) + "\n");
  }
}

/**
 * Sends a feedback review email request to the customer.
 */
export async function sendOrderFeedbackRequest(order: any) {
  const orderUrl = `http://localhost:3000/checkout/success/${order.id}`;
  const emailSubject = `SpiceCraft: How was your meal? (Order #${order.id.slice(0, 8).toUpperCase()})`;

  const emailHtml = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 0; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff; overflow: hidden;">
      <!-- Top Banner -->
      <div style="background: linear-gradient(135deg, #f97316, #ea580c); padding: 30px 25px; text-align: center;">
        <h1 style="color: #ffffff; margin: 0; font-size: 28px; letter-spacing: -0.5px;">🍛 SpiceCraft</h1>
        <p style="font-size: 12px; color: rgba(255,255,255,0.85); text-transform: uppercase; letter-spacing: 2px; margin-top: 6px;">We Value Your Feedback</p>
      </div>

      <div style="padding: 25px; text-align: center;">
        <h2 style="color: #0f172a; margin-top: 0; font-size: 20px;">Hi ${order.customerName},</h2>
        <p style="font-size: 14px; color: #475569; line-height: 1.6; max-width: 480px; margin: 0 auto 25px auto;">
          We hope you thoroughly enjoyed your gourmet meal from SpiceCraft! Our chefs prepare every dish with selected ingredients, and we'd love to know about your dining experience.
        </p>

        <!-- Star Ratings Mock Container -->
        <div style="margin: 30px 0; background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <p style="margin: 0 0 12px 0; font-size: 13px; font-weight: bold; color: #334155; text-transform: uppercase; letter-spacing: 0.5px;">Rate Your Experience</p>
          <div style="font-size: 32px; letter-spacing: 8px;">
            <a href="${orderUrl}?rating=5" style="text-decoration: none; color: #f59e0b;">⭐</a>
            <a href="${orderUrl}?rating=4" style="text-decoration: none; color: #f59e0b;">⭐</a>
            <a href="${orderUrl}?rating=3" style="text-decoration: none; color: #f59e0b;">⭐</a>
            <a href="${orderUrl}?rating=2" style="text-decoration: none; color: #f59e0b;">⭐</a>
            <a href="${orderUrl}?rating=1" style="text-decoration: none; color: #f59e0b;">⭐</a>
          </div>
          <p style="margin: 10px 0 0 0; font-size: 11px; color: #64748b;">Click a star above to rate live on the tracking page</p>
        </div>

        <!-- CTA -->
        <div style="text-align: center; margin: 30px 0 15px 0;">
          <a href="${orderUrl}" style="background: linear-gradient(135deg, #f97316, #ea580c); color: #ffffff; padding: 14px 30px; border-radius: 10px; text-decoration: none; font-weight: bold; font-size: 14px; display: inline-block; box-shadow: 0 4px 12px -2px rgba(249,115,22,0.35);">
            ✍️ Leave a Written Review
          </a>
        </div>
      </div>

      <!-- Footer Info -->
      <div style="background: #f8fafc; text-align: center; padding: 18px 25px; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
        <p style="margin: 0;">You received this feedback request because your order was recently marked as delivered.</p>
        <p style="margin: 5px 0 0 0;">© 2026 SpiceCraft Gourmet Deliveries. All Rights Reserved.</p>
      </div>
    </div>
  `;

  const emailText = 
    `Hello ${order.customerName},\n\n` +
    `We hope you enjoyed your meal from SpiceCraft!\n\n` +
    `Please take a moment to rate your experience by visiting: ${orderUrl}\n\n` +
    `Thank you for dining with SpiceCraft!`;

  await emailService.sendEmail({
    to: order.customerEmail,
    subject: emailSubject,
    html: emailHtml,
    text: emailText,
  });
  console.log(`[Notification Manager] ✅ Post-delivery feedback request sent to ${order.customerEmail}`);
}
