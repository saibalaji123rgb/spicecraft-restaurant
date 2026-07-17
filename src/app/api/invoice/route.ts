import { NextRequest, NextResponse } from "next/server";
import { getOrderById } from "@/app/actions/orders";
import { generateInvoicePdf } from "@/lib/pdfGenerator";
import { getCurrentUser } from "@/app/actions/authActions";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get("orderId");
    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId parameter" }, { status: 400 });
    }

    // Authenticate user
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch order
    const order = await getOrderById(orderId);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Security Gate: Verify if customer is downloading their own invoice or if staff is downloading it
    const isOwnOrder = order.customerEmail.toLowerCase() === user.email.toLowerCase() || order.userId === user.id;
    const isStaff = ["SUPER_ADMIN", "MANAGER", "KITCHEN_STAFF"].includes(user.role.toUpperCase());

    if (!isOwnOrder && !isStaff) {
      return NextResponse.json({ error: "Forbidden: Access denied" }, { status: 403 });
    }

    // Generate PDF invoice buffer using pdfkit
    const pdfBuffer = await generateInvoicePdf(order);

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="invoice-${order.id.slice(0, 8).toUpperCase()}.pdf"`,
      },
    });
  } catch (err: any) {
    console.error("[api/invoice] Error generating PDF download:", err);
    return NextResponse.json({ error: err.message || "Failed to generate invoice PDF" }, { status: 500 });
  }
}
