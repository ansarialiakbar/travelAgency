import nodemailer, { type Transporter } from "nodemailer";
import { db } from "../../config/db";
import { env } from "../../config/env";
import type { BookingDetailDto } from "../../modules/bookings/bookings.service";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailProvider {
  readonly name: string;
  sendMail(message: EmailMessage): Promise<void>;
}

class ConsoleEmailProvider implements EmailProvider {
  readonly name = "console";

  async sendMail(message: EmailMessage): Promise<void> {
    console.info(
      `[Email:Console] To=${message.to} | Subject="${message.subject}" | Body="${message.text.replace(/\s+/g, " ").slice(0, 140)}"`
    );
  }
}

class SmtpEmailProvider implements EmailProvider {
  readonly name = "smtp";
  private transporter: Transporter | null = null;

  private getTransporter(): Transporter {
    if (!env.SMTP_HOST) {
      throw new Error("SMTP_HOST is not configured while EMAIL_PROVIDER=smtp");
    }

    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        ...(env.SMTP_USER && env.SMTP_PASS
          ? {
              auth: {
                user: env.SMTP_USER,
                pass: env.SMTP_PASS,
              },
            }
          : {}),
      });
    }

    return this.transporter;
  }

  async sendMail(message: EmailMessage): Promise<void> {
    const transporter = this.getTransporter();
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to: message.to,
      subject: message.subject,
      text: message.text,
      ...(message.html ? { html: message.html } : {}),
    });
  }
}

function createConfiguredEmailProvider(): EmailProvider {
  if (env.EMAIL_PROVIDER === "smtp") {
    return new SmtpEmailProvider();
  }
  return new ConsoleEmailProvider();
}

let activeProvider: EmailProvider = createConfiguredEmailProvider();

export function setEmailProvider(provider: EmailProvider): void {
  activeProvider = provider;
}

export function resetEmailProvider(): void {
  activeProvider = createConfiguredEmailProvider();
}

export async function sendEmailSafely(message: EmailMessage): Promise<boolean> {
  try {
    await activeProvider.sendMail(message);
    return true;
  } catch (err) {
    console.error(
      `[Email:${activeProvider.name}] Non-fatal delivery error to ${message.to}:`,
      err instanceof Error ? err.message : err
    );
    return false;
  }
}

async function resolveAgencyEmailRecipient(): Promise<string | null> {
  if (env.AGENCY_NOTIFICATION_EMAIL) {
    return env.AGENCY_NOTIFICATION_EMAIL;
  }
  try {
    const row = await db("site_settings")
      .where({ key: "general" })
      .first("email");
    return row?.email ? String(row.email) : null;
  } catch {
    return null;
  }
}

export async function sendNewEnquiryEmailNotification(params: {
  enquiryReference: string;
  fullName: string;
  mobileNumber: string;
  email: string | null;
  destination: string;
  travelDate: string;
  travellers: number;
}): Promise<boolean> {
  const recipient = await resolveAgencyEmailRecipient();
  if (!recipient) return false;

  const text = [
    `New travel enquiry received (${params.enquiryReference}).`,
    `Customer: ${params.fullName}`,
    `Phone: +91 ${params.mobileNumber}`,
    ...(params.email ? [`Email: ${params.email}`] : []),
    `Destination: ${params.destination}`,
    `Travel Date: ${params.travelDate}`,
    `Travellers: ${params.travellers}`,
  ].join("\n");

  return sendEmailSafely({
    to: recipient,
    subject: `[ExploreWorld] New Enquiry ${params.enquiryReference} – ${params.destination}`,
    text,
  });
}

export async function sendEnquiryAssignedEmailNotification(params: {
  adminEmail: string;
  adminName: string;
  enquiryReference: string;
  customerName: string;
  destination: string;
}): Promise<boolean> {
  return sendEmailSafely({
    to: params.adminEmail,
    subject: `[ExploreWorld] Enquiry ${params.enquiryReference} Assigned to You`,
    text: [
      `Hello ${params.adminName},`,
      `Enquiry ${params.enquiryReference} from ${params.customerName} (${params.destination}) has been assigned to you for follow-up.`,
    ].join("\n\n"),
  });
}

export async function sendBookingConfirmationEmail(
  booking: BookingDetailDto
): Promise<void> {
  const agencyEmail = await resolveAgencyEmailRecipient();

  if (booking.customerEmail) {
    await sendEmailSafely({
      to: booking.customerEmail,
      subject: `Booking Confirmation ${booking.bookingReference} – ${booking.packageName}`,
      text: [
        `Dear ${booking.customerName},`,
        `Your booking ${booking.bookingReference} for ${booking.packageName} is currently marked as ${booking.status.toUpperCase()}.`,
        `Travel Dates: ${booking.travelStartDate} to ${booking.travelEndDate}`,
        `Travellers: ${booking.travellers}`,
        `Agreed Total: ${booking.currency} ${booking.agreedTotalAmount.toLocaleString("en-IN")}`,
        `Amount Paid: ${booking.currency} ${booking.amountPaid.toLocaleString("en-IN")}`,
        `Remaining Balance: ${booking.currency} ${booking.remainingAmount.toLocaleString("en-IN")}`,
      ].join("\n"),
    });
  }

  if (agencyEmail) {
    await sendEmailSafely({
      to: agencyEmail,
      subject: `[ExploreWorld] Booking ${booking.bookingReference} (${booking.status.toUpperCase()})`,
      text: `Booking ${booking.bookingReference} for ${booking.customerName} (${booking.packageName}) — Agreed ${booking.currency} ${booking.agreedTotalAmount}.`,
    });
  }
}
