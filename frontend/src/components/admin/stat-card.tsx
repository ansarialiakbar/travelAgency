import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
  icon: LucideIcon;
}

export function StatCard({
  title,
  value,
  subtitle,
  href,
  linkLabel,
  icon: Icon,
}: StatCardProps) {
  return (
    <Card className="transition-shadow hover:shadow-sm">
      <CardHeader className="pb-2">
        <CardDescription className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-muted-foreground">
          <span>{title}</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-soft text-teal-dark">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        </CardDescription>
        <CardTitle className="text-3xl font-bold tracking-tight text-navy">
          {value}
        </CardTitle>
      </CardHeader>
      {(subtitle || href) && (
        <CardContent>
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
          {href && linkLabel && (
            <Link
              href={href}
              className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-teal hover:text-teal-dark hover:underline"
            >
              <span>{linkLabel}</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          )}
        </CardContent>
      )}
    </Card>
  );
}
