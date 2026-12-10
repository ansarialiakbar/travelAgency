import PDFDocument from "pdfkit";
import type { BookingDetailDto } from "../../modules/bookings/bookings.service";
import type { SiteSettingsDto } from "../../modules/settings/settings.service";

function formatMoney(currency: string, amount: number): string {
  return `${currency} ${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function generateBookingConfirmationPdf(
  booking: BookingDetailDto,
  settings: SiteSettingsDto
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 48,
      info: {
        Title: `Booking Confirmation ${booking.bookingReference}`,
        Author: settings.agencyName,
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const navy = "#0F1E36";
    const teal = "#0D9488";
    const muted = "#475569";
    const border = "#CBD5E1";

    // Header Banner
    doc
      .rect(48, 48, doc.page.width - 96, 78)
      .fill(navy);

    doc
      .fillColor("#FFFFFF")
      .font("Helvetica-Bold")
      .fontSize(20)
      .text(settings.agencyName, 64, 64);

    doc
      .fillColor("#99F6E4")
      .font("Helvetica")
      .fontSize(10)
      .text(settings.tagline, 64, 88);

    doc
      .fillColor("#E2E8F0")
      .fontSize(9)
      .text(
        `${settings.phoneDisplay}  |  ${settings.email}`,
        64,
        104
      );

    // Title & Booking Reference
    let cursorY = 148;
    doc
      .fillColor(navy)
      .font("Helvetica-Bold")
      .fontSize(16)
      .text("BOOKING CONFIRMATION SUMMARY", 48, cursorY);

    doc
      .fillColor(teal)
      .font("Helvetica-Bold")
      .fontSize(12)
      .text(`Ref: ${booking.bookingReference}`, 48, cursorY + 2, {
        align: "right",
      });

    cursorY += 24;
    doc
      .fillColor(muted)
      .font("Helvetica")
      .fontSize(10)
      .text(
        `Status: ${booking.status.toUpperCase()}   |   Issued On: ${new Date().toLocaleDateString(
          "en-IN"
        )}`,
        48,
        cursorY
      );

    cursorY += 20;
    doc.moveTo(48, cursorY).lineTo(doc.page.width - 48, cursorY).strokeColor(border).stroke();
    cursorY += 16;

    // Customer & Trip Details Two-Column Block
    const col1X = 48;
    const col2X = 305;

    doc
      .fillColor(navy)
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("Traveller Details", col1X, cursorY)
      .text("Trip & Package Details", col2X, cursorY);

    cursorY += 16;
    doc.fillColor("#1E293B").font("Helvetica").fontSize(10);

    doc.text(`Name: ${booking.customerName}`, col1X, cursorY);
    doc.text(`Package: ${booking.packageName}`, col2X, cursorY, { width: 240 });

    cursorY += 16;
    doc.text(`Mobile: +91 ${booking.customerPhone}`, col1X, cursorY);
    doc.text(
      `Dates: ${booking.travelStartDate} to ${booking.travelEndDate}`,
      col2X,
      cursorY
    );

    cursorY += 16;
    doc.text(
      `Email: ${booking.customerEmail ?? "Not provided"}`,
      col1X,
      cursorY
    );
    doc.text(`Travellers: ${booking.travellers}`, col2X, cursorY);

    if (booking.enquiryReference) {
      cursorY += 16;
      doc.text(`Originating Enquiry: ${booking.enquiryReference}`, col2X, cursorY);
    }

    cursorY += 28;

    // Financial Summary Box
    doc
      .roundedRect(48, cursorY, doc.page.width - 96, 62, 6)
      .fillAndStroke("#F8FAFC", border);

    const summaryTop = cursorY + 12;
    doc
      .fillColor(muted)
      .font("Helvetica")
      .fontSize(9)
      .text("AGREED TOTAL", 66, summaryTop)
      .text("AMOUNT PAID", 230, summaryTop)
      .text("REMAINING BALANCE", 390, summaryTop);

    doc
      .fillColor(navy)
      .font("Helvetica-Bold")
      .fontSize(13)
      .text(formatMoney(booking.currency, booking.agreedTotalAmount), 66, summaryTop + 16)
      .fillColor("#047857")
      .text(formatMoney(booking.currency, booking.amountPaid), 230, summaryTop + 16)
      .fillColor(navy)
      .text(formatMoney(booking.currency, booking.remainingAmount), 390, summaryTop + 16);

    cursorY += 82;

    // Payment History Ledger
    doc
      .fillColor(navy)
      .font("Helvetica-Bold")
      .fontSize(11)
      .text("Payment History", 48, cursorY);
    cursorY += 18;

    if (booking.payments.length === 0) {
      doc
        .fillColor(muted)
        .font("Helvetica-Oblique")
        .fontSize(10)
        .text("No manual payments have been recorded against this booking yet.", 48, cursorY);
      cursorY += 22;
    } else {
      // Table header
      doc.fillColor(muted).font("Helvetica-Bold").fontSize(9);
      doc.text("DATE", 48, cursorY);
      doc.text("METHOD", 135, cursorY);
      doc.text("REFERENCE", 235, cursorY);
      doc.text("STATUS", 380, cursorY);
      doc.text("AMOUNT", 455, cursorY, { width: 92, align: "right" });
      cursorY += 14;
      doc.moveTo(48, cursorY).lineTo(doc.page.width - 48, cursorY).strokeColor(border).stroke();
      cursorY += 8;

      doc.font("Helvetica").fontSize(9).fillColor("#1E293B");
      for (const p of booking.payments) {
        if (cursorY > doc.page.height - 130) {
          doc.addPage();
          cursorY = 48;
        }
        const dateStr = new Date(p.paidAt ?? p.createdAt).toLocaleDateString("en-IN");
        const prefix = p.paymentStatus === "refunded" ? "-" : "";
        doc.text(dateStr, 48, cursorY);
        doc.text(p.paymentMethod.replace("_", " ").toUpperCase(), 135, cursorY);
        doc.text(p.transactionReference ?? "-", 235, cursorY, { width: 135 });
        doc.text(p.paymentStatus.toUpperCase(), 380, cursorY);
        doc.text(
          `${prefix}${formatMoney(p.currency, p.amount)}`,
          455,
          cursorY,
          { width: 92, align: "right" }
        );
        cursorY += 18;
      }
      cursorY += 10;
    }

    // Notes if present
    if (booking.notes) {
      if (cursorY > doc.page.height - 140) {
        doc.addPage();
        cursorY = 48;
      }
      doc.fillColor(navy).font("Helvetica-Bold").fontSize(11).text("Booking Notes", 48, cursorY);
      cursorY += 14;
      doc
        .fillColor("#334155")
        .font("Helvetica")
        .fontSize(9.5)
        .text(booking.notes, 48, cursorY, { width: doc.page.width - 96 });
      cursorY = doc.y + 18;
    }

    // Terms & Conditions
    if (cursorY > doc.page.height - 130) {
      doc.addPage();
      cursorY = 48;
    }
    doc.moveTo(48, cursorY).lineTo(doc.page.width - 48, cursorY).strokeColor(border).stroke();
    cursorY += 14;
    doc
      .fillColor(navy)
      .font("Helvetica-Bold")
      .fontSize(10)
      .text("Terms & Conditions", 48, cursorY);
    cursorY += 14;

    const terms = [
      "1. All hotel rooms, flights, and transfers are subject to confirmed availability and timely payment.",
      "2. Outstanding balance must be settled prior to travel departure per the agreed payment schedule.",
      "3. Cancellation or date modification requests are governed by airline, hotel, and supplier policies.",
      `4. Office Address: ${settings.address}`,
    ];
    doc.fillColor(muted).font("Helvetica").fontSize(8.5);
    for (const line of terms) {
      doc.text(line, 48, cursorY, { width: doc.page.width - 96 });
      cursorY = doc.y + 4;
    }

    doc.end();
  });
}
