import { Badge } from "@/components/ui/badge";

type KnownStatus =
  | "new"
  | "contacted"
  | "quoted"
  | "closed"
  | "active"
  | "published"
  | "hidden"
  | "draft"
  | "featured"
  | "pending"
  | "confirmed"
  | "cancelled"
  | "completed";

const STATUS_STYLE_MAP: Record<
  KnownStatus,
  { variant: "warning" | "default" | "success" | "secondary" | "destructive" | "outline"; label: string }
> = {
  new: { variant: "warning", label: "New" },
  contacted: { variant: "default", label: "Contacted" },
  quoted: { variant: "success", label: "Quoted" },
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
