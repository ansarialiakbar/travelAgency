import type { EnquiryStatus } from "@/types/api";

export const ENQUIRY_STATUS_OPTIONS: Array<{
  value: EnquiryStatus;
  label: string;
}> = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "quoted", label: "Quoted" },
  { value: "closed", label: "Closed" },
];

export const ENQUIRY_STATUS_BADGE_VARIANT: Record<
  EnquiryStatus,
  "warning" | "default" | "success" | "secondary"
> = {
  new: "warning",
  contacted: "default",
  quoted: "success",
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
