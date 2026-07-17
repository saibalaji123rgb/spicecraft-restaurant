import PDFDocument from "pdfkit";

/**
 * Generates a styled A4 PDF invoice for a SpiceCraft order.
 * Returns a Promise that resolves to a Node Buffer containing the PDF document.
 */
export function generateInvoicePdf(order: any): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: "A4", margin: 50 });
      const chunks: Buffer[] = [];

      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", (err: Error) => reject(err));

      // Colors
      const primaryColor = "#f97316"; // SpiceCraft orange
      const darkColor = "#0f172a";
      const lightGrey = "#e2e8f0";

      // 1. Header Branded Logo
      doc.fillColor(primaryColor).fontSize(24).font("Helvetica-Bold").text("🍛 SpiceCraft", 50, 50);
      doc.fillColor(darkColor).fontSize(10).font("Helvetica").text("Premium Gourmet Kitchen", 50, 75);
      
      // 2. Title & Date Metadata
      doc.fontSize(16).font("Helvetica-Bold").text("INVOICE", 400, 50, { align: "right" });
      doc.fontSize(9).font("Helvetica").text(`Order ID: #${order.id.slice(0, 8).toUpperCase()}`, 400, 75, { align: "right" });
      doc.text(`Date: ${new Date(order.createdAt).toLocaleDateString()}`, 400, 90, { align: "right" });

      // Separator line
      doc.strokeColor(lightGrey).lineWidth(1).moveTo(50, 110).lineTo(545, 110).stroke();

      // 3. Billing & Payment Information Columns
      doc.fontSize(10).font("Helvetica-Bold").text("Deliver To:", 50, 130);
      doc.font("Helvetica").fontSize(9);
      doc.text(`Name: ${order.customerName}`, 50, 145);
      doc.text(`Address: ${order.address}, ${order.city} - ${order.zipCode}`, 50, 160);
      doc.text(`Phone: ${order.customerPhone}`, 50, 175);

      doc.font("Helvetica-Bold").fontSize(10).text("Payment Method:", 350, 130);
      doc.font("Helvetica").fontSize(9);
      doc.text(order.paymentMethod.toUpperCase(), 350, 145);

      // Separator before items list
      doc.strokeColor(lightGrey).lineWidth(1).moveTo(50, 205).lineTo(545, 205).stroke();

      // 4. Items Table Header
      const tableHeaderTop = 220;
      doc.font("Helvetica-Bold").fontSize(10);
      doc.text("Item Description", 50, tableHeaderTop);
      doc.text("Qty", 300, tableHeaderTop, { width: 30, align: "center" });
      doc.text("Unit Price", 360, tableHeaderTop, { width: 60, align: "right" });
      doc.text("Total", 460, tableHeaderTop, { width: 85, align: "right" });

      // Thick header separator
      doc.strokeColor(darkColor).lineWidth(1).moveTo(50, 235).lineTo(545, 235).stroke();

      // 5. Render Table Item Rows
      let currentY = 245;
      doc.font("Helvetica").fontSize(9);
      
      order.items.forEach((item: any) => {
        const itemTitle = item.product.name;
        const qty = item.quantity;
        const price = item.price;
        const total = price * qty;

        doc.fillColor(darkColor);
        doc.text(itemTitle, 50, currentY);
        doc.text(qty.toString(), 300, currentY, { width: 30, align: "center" });
        doc.text(`INR ${price.toFixed(0)}`, 360, currentY, { width: 60, align: "right" });
        doc.text(`INR ${total.toFixed(0)}`, 460, currentY, { width: 85, align: "right" });

        currentY += 20;

        // Light row divider
        doc.strokeColor(lightGrey).lineWidth(0.5).moveTo(50, currentY - 5).lineTo(545, currentY - 5).stroke();
      });

      // 6. Subtotal & Charges Breakout Summary
      currentY += 10;
      doc.font("Helvetica").fontSize(9).fillColor(darkColor);

      const subtotal = order.items.reduce((acc: number, item: any) => acc + item.price * item.quantity, 0);
      const deliveryFee = order.deliveryFee ?? 50;
      const packagingFee = 15;
      const tax = order.taxAmount ?? (subtotal * 0.05);
      const discount = order.discountAmount ?? 0;

      doc.text("Subtotal", 300, currentY);
      doc.text(`INR ${subtotal.toFixed(0)}`, 460, currentY, { width: 85, align: "right" });
      currentY += 15;

      doc.text("Delivery Fee", 300, currentY);
      doc.text(`INR ${deliveryFee.toFixed(0)}`, 460, currentY, { width: 85, align: "right" });
      currentY += 15;

      doc.text("Packaging Charges", 300, currentY);
      doc.text(`INR ${packagingFee.toFixed(0)}`, 460, currentY, { width: 85, align: "right" });
      currentY += 15;

      doc.text("GST Tax (5%)", 300, currentY);
      doc.text(`INR ${tax.toFixed(0)}`, 460, currentY, { width: 85, align: "right" });
      currentY += 15;

      if (discount > 0) {
        doc.fillColor("#10b981");
        doc.text("Coupon Discount", 300, currentY);
        doc.text(`-INR ${discount.toFixed(0)}`, 460, currentY, { width: 85, align: "right" });
        currentY += 15;
      }

      // Divider line
      doc.strokeColor(lightGrey).lineWidth(1).moveTo(300, currentY).lineTo(545, currentY).stroke();
      currentY += 8;

      doc.font("Helvetica-Bold").fontSize(11).fillColor(primaryColor);
      doc.text("Grand Total", 300, currentY);
      doc.text(`INR ${order.total.toFixed(0)}`, 460, currentY, { width: 85, align: "right" });

      // 7. Footer
      const footerTop = 750;
      doc.strokeColor(lightGrey).lineWidth(1).moveTo(50, footerTop - 15).lineTo(545, footerTop - 15).stroke();
      doc.fillColor("#94a3b8").fontSize(8).font("Helvetica").text("SpiceCraft Gourmet Deliveries © 2026. All rights reserved.", 50, footerTop, { align: "center" });
      doc.text("Thank you for ordering with SpiceCraft! Contact support@spicecraft.com for help.", 50, footerTop + 12, { align: "center" });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
