import type {
  BookingStatus,
  EnquiryStatus,
  PaymentMethod,
  PaymentStatus,
} from "@/types/api";

export const ENQUIRY_STATUS_OPTIONS: Array<{
  value: EnquiryStatus;
  label: string;
}> = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "follow_up", label: "Follow-up" },
  { value: "quoted", label: "Quoted" },
  { value: "converted", label: "Converted" },
  { value: "cancelled", label: "Cancelled" },
];

export const ENQUIRY_STATUS_BADGE_VARIANT: Record<
  EnquiryStatus,
  "warning" | "default" | "success" | "secondary" | "destructive"
> = {
  new: "warning",
  contacted: "default",
  follow_up: "warning",
  quoted: "success",
  converted: "success",
  cancelled: "destructive",
  closed: "secondary",
};

export const BOOKING_STATUS_OPTIONS: Array<{
  value: BookingStatus;
  label: string;
}> = [
  { value: "pending", label: "Pending Confirmation" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export const PAYMENT_METHOD_OPTIONS: Array<{
  value: PaymentMethod;
  label: string;
}> = [
  { value: "upi", label: "UPI" },
  { value: "bank_transfer", label: "Bank Transfer (NEFT / IMPS / RTGS)" },
  { value: "card", label: "Card (POS / Manual)" },
  { value: "cash", label: "Cash" },
  { value: "cheque", label: "Cheque" },
  { value: "other", label: "Other" },
];

export const PAYMENT_STATUS_OPTIONS: Array<{
  value: PaymentStatus;
  label: string;
}> = [
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending Clearance" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

export function isOwnerRole(role?: string | null): boolean {
  return role === "owner" || role === "admin";
}

export function isAdminPanelRole(role?: string | null): boolean {
  return role === "owner" || role === "admin" || role === "staff";
}

export function linesToArray(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function arrayToLines(items: string[]): string {
  return items.join("\n");
}
