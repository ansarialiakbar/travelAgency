import type { EnquiryStatus } from "@/types/api";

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

export function linesToArray(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function arrayToLines(items: string[]): string {
  return items.join("\n");
}
