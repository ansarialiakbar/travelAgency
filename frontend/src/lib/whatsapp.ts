import { SITE_CONFIG } from "@/lib/config";
import type { EnquiryFormData } from "@/types";

/**
 * Removes spaces, '+', dashes, or other formatting characters so wa.me receives digits only.
 */
export function normalizeWhatsAppPhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

/**
 * Builds an official WhatsApp Click-to-Chat URL (https://wa.me/<number>?text=<encoded>).
 */
export function buildWhatsAppUrl(
  message: string,
  phoneNumber: string = SITE_CONFIG.whatsappNumber
): string {
  const cleanPhone = normalizeWhatsAppPhone(phoneNumber);
  const encodedMessage = encodeURIComponent(message.trim());
  return `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
}

export function buildGeneralQuoteMessage(
  agencyName: string = SITE_CONFIG.agencyName
): string {
  return [
    `Hello ${agencyName},`,
    "I would like to plan a trip and request a customized holiday quote.",
    "Please share available options and next steps.",
  ].join("\n");
}

export function buildDestinationEnquiryMessage(
  destinationName: string,
  agencyName: string = SITE_CONFIG.agencyName
): string {
  return [
    `Hello ${agencyName},`,
    `I am interested in exploring holiday packages for *${destinationName}*.`,
    "Could you please share itinerary options and approximate pricing?",
  ].join("\n");
}

export function buildPackageEnquiryMessage(
  packageName: string,
  duration: string,
  priceDisplay: string,
  agencyName: string = SITE_CONFIG.agencyName
): string {
  return [
    `Hello ${agencyName},`,
    `I would like to enquire about the *${packageName}* package (${duration}, illustrative price ${priceDisplay}).`,
    "Please share the detailed itinerary and availability.",
  ].join("\n");
}

export function buildContactEnquiryMessage(
  data: EnquiryFormData,
  agencyName: string = SITE_CONFIG.agencyName
): string {
  const lines = [
    `Hello ${agencyName},`,
    "I would like to request a travel enquiry with the following details:",
    "",
    `*Full Name:* ${data.fullName.trim()}`,
    `*Mobile Number:* ${data.mobileNumber.trim()}`,
    ...(data.email?.trim() ? [`*Email:* ${data.email.trim()}`] : []),
    `*Destination:* ${data.destination.trim()}`,
    `*Preferred Travel Date:* ${data.travelDate}`,
    `*Number of Travellers:* ${data.travellers}`,
  ];

  if (data.message.trim()) {
    lines.push(`*Additional Message:* ${data.message.trim()}`);
  }

  return lines.join("\n");
}

/**
 * Opens WhatsApp in a new browser tab with security flags.
 */
export function openWhatsAppChat(
  message: string,
  phoneNumber: string = SITE_CONFIG.whatsappNumber
): void {
  const url = buildWhatsAppUrl(message, phoneNumber);
  window.open(url, "_blank", "noopener,noreferrer");
}
