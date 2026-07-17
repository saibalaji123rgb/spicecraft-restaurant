"use server";

import { db } from "@/lib/db";
import { getCurrentUser } from "./authActions";
import { revalidatePath } from "next/cache";

/**
 * Create a new support ticket
 */
export async function createSupportTicket(data: { subject: string; category: string; message: string }) {
  try {
    const user = await getCurrentUser();
    
    const customerName = user?.name || "Guest Customer";
    const customerEmail = user?.email || "guest@spicecraft.com";

    const ticket = await db.ticket.create({
      data: {
        userId: user?.id || null,
        customerName,
        customerEmail,
        subject: `[${data.category}] ${data.subject}`,
        message: data.message,
        status: "OPEN",
      },
    });

    // Simulate bot reply in DB by updating response
    setTimeout(async () => {
      try {
        await db.ticket.update({
          where: { id: ticket.id },
          data: {
            response: `Hello! Thanks for reaching out about [${data.category}]. A SpiceCraft manager will assist you shortly.`,
          },
        });
      } catch (err) {
        console.error("Delayed bot reply failed:", err);
      }
    }, 1500);

    revalidatePath("/support");
    return { success: true, ticketId: ticket.id };
  } catch (err: any) {
    console.error("[createSupportTicket] Error:", err);
    return { success: false, error: err.message || "Failed to submit ticket" };
  }
}

/**
 * Get all support tickets opened by the current user
 */
export async function getCustomerTickets() {
  try {
    const user = await getCurrentUser();
    if (!user) return [];

    return await db.ticket.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });
  } catch (err) {
    console.error("[getCustomerTickets] Error:", err);
    return [];
  }
}

/**
 * Get details for a specific ticket
 */
export async function getTicketDetails(ticketId: string) {
  try {
    return await db.ticket.findUnique({
      where: { id: ticketId },
    });
  } catch (err) {
    console.error("[getTicketDetails] Error:", err);
    return null;
  }
}

/**
 * Send a new message: appends message history and updates bot response
 */
export async function sendTicketMessage(ticketId: string, content: string) {
  try {
    const ticket = await db.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new Error("Ticket not found");

    // Append new customer message to main message content
    const updatedMessage = ticket.message + `\n\n[Customer]: ${content}`;

    await db.ticket.update({
      where: { id: ticketId },
      data: {
        message: updatedMessage,
      },
    });

    // Trigger AI Agent auto reply templates
    let reply = "Got your message. We are reviewing it!";
    const query = content.toLowerCase();
    if (query.includes("payment") || query.includes("refund")) {
      reply = "Our billing team usually processes refunds within 2-3 business days. If this is an emergency, please call us directly.";
    } else if (query.includes("delivery") || query.includes("late") || query.includes("where")) {
      reply = "You can track your order status in real-time. If it shows delayed, it could be due to active weather or peak hours.";
    } else if (query.includes("hi") || query.includes("hello")) {
      reply = "Hi there! How can I help you today with your SpiceCraft experience?";
    }

    // Simulate bot agent posting after short timeout
    setTimeout(async () => {
      try {
        const t = await db.ticket.findUnique({ where: { id: ticketId } });
        const updatedResponse = (t?.response ? t.response + "\n\n" : "") + `[AI Helper]: ${reply}`;
        await db.ticket.update({
          where: { id: ticketId },
          data: {
            response: updatedResponse,
          },
        });
      } catch (err) {
        console.error("Delayed bot message send failed:", err);
      }
    }, 1200);

    revalidatePath("/support");
    return { success: true };
  } catch (err: any) {
    console.error("[sendTicketMessage] Error:", err);
    return { success: false, error: err.message };
  }
}
