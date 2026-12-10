import { Badge } from "@/components/ui/badge";

type KnownStatus =
  | "new"
  | "contacted"
  | "follow_up"
  | "quoted"
  | "converted"
  | "cancelled"
  | "closed"
  | "active"
  | "published"
  | "hidden"
  | "draft"
  | "featured"
  | "pending"
  | "confirmed"
  | "completed"
  | "paid"
  | "failed"
  | "refunded";

const STATUS_STYLE_MAP: Record<
  KnownStatus,
  { variant: "warning" | "default" | "success" | "secondary" | "destructive" | "outline"; label: string }
> = {
  new: { variant: "warning", label: "New" },
  contacted: { variant: "default", label: "Contacted" },
  follow_up: { variant: "warning", label: "Follow-up" },
  quoted: { variant: "success", label: "Quoted" },
  converted: { variant: "success", label: "Converted" },
  closed: { variant: "secondary", label: "Closed" },
  active: { variant: "success", label: "Active" },
  published: { variant: "success", label: "Published" },
  hidden: { variant: "secondary", label: "Hidden" },
  draft: { variant: "secondary", label: "Draft" },
  featured: { variant: "outline", label: "Featured" },
  pending: { variant: "warning", label: "Pending" },
  confirmed: { variant: "success", label: "Confirmed" },
  cancelled: { variant: "destructive", label: "Cancelled" },
  completed: { variant: "default", label: "Completed" },
  paid: { variant: "success", label: "Paid" },
  failed: { variant: "destructive", label: "Failed" },
  refunded: { variant: "secondary", label: "Refunded" },
};

export function StatusBadge({
  status,
  label,
}: {
  status: KnownStatus | string;
  label?: string;
}) {
  const normalized = status.toLowerCase() as KnownStatus;
  const meta = STATUS_STYLE_MAP[normalized] ?? {
    variant: "secondary" as const,
    label: status,
  };

  return <Badge variant={meta.variant}>{label ?? meta.label}</Badge>;
}
