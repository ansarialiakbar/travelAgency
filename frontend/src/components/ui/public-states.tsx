"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Compass, RefreshCw } from "lucide-react";

export function PublicErrorState({
  title = "Unable to load content",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  const router = useRouter();

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    } else {
      router.refresh();
    }
  };

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 px-6 py-10 text-center"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-100 text-red-700">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </span>
      <h3 className="mt-3 text-base font-bold text-navy">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-ink-muted">{message}</p>
      <button
        type="button"
        onClick={handleRetry}
        className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-navy-light"
      >
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        Retry
      </button>
    </div>
  );
}

export function PublicEmptyState({
  title,
  description,
  actionLabel,
  actionHref,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-border-subtle bg-surface px-6 py-12 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-soft text-teal-dark">
        <Compass className="h-5 w-5" aria-hidden="true" />
      </span>
      <h3 className="mt-3 text-base font-bold text-navy">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-ink-muted">{description}</p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="mt-5 inline-flex items-center justify-center rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-dark"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

export function CardGridSkeleton({
  count = 4,
  columns = 4,
}: {
  count?: number;
  columns?: 2 | 3 | 4;
}) {
  const gridClass =
    columns === 2
      ? "grid gap-8 md:grid-cols-2"
      : columns === 3
        ? "grid gap-6 md:grid-cols-3"
        : "grid gap-6 sm:grid-cols-2 lg:grid-cols-4";

  return (
    <div className={gridClass} aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-xl border border-border-subtle bg-surface p-4 shadow-xs"
        >
          <div className="aspect-[4/3] w-full animate-pulse rounded-lg bg-slate-200" />
          <div className="mt-4 space-y-2.5">
            <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200" />
            <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-5/6 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}
