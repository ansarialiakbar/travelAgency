"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Loader2, Route } from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api";
import type { TourPackageRecord } from "@/types/api";
import { useAdminUser } from "@/components/admin/admin-shell";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { StatusBanner } from "@/components/admin/status-banner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminItinerariesPage() {
  const adminUser = useAdminUser();
  const [packages, setPackages] = useState<TourPackageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!adminUser) return;
    let active = true;

    apiRequest<{ status: "ok"; packages: TourPackageRecord[] }>(
      "/admin/packages?limit=100"
    )
      .then((res) => {
        if (!active) return;
        setPackages(res.packages);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Failed to load tour packages"
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [adminUser]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Itinerary Builder Directory"
        description="Choose any tour package below to add, edit, reorder, or preview its day-by-day schedule."
      />

      {error && <StatusBanner variant="error" message={error} />}

      <Card>
        <CardHeader>
          <CardTitle>Select a Package ({packages.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-teal" />
              <span>Loading tour packages...</span>
            </div>
          ) : packages.length === 0 ? (
            <EmptyState
              icon={Route}
              title="No Tour Packages Created Yet"
              description="Create a tour package first, then build its day-by-day itinerary."
              action={
                <Button asChild>
                  <Link href="/admin/packages">Open Tour Packages</Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg) => {
                const isPub = pkg.isPublished ?? pkg.isActive;
                return (
                  <div
                    key={pkg.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-canvas p-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground">
                          {pkg.destinationName}
                        </span>
                        <StatusBadge
                          status={isPub ? "published" : "draft"}
                          label={isPub ? "Published" : "Draft"}
                        />
                      </div>
                      <h3 className="text-base font-bold text-navy">
                        {pkg.title ?? pkg.name}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {pkg.duration} &bull; {pkg.itinerary?.length ?? 0}{" "}
                        configured days
                      </p>
                    </div>

                    <Button asChild variant="outline" size="sm" className="w-full">
                      <Link href={`/admin/packages/${pkg.id}/itinerary`}>
                        <Route className="h-3.5 w-3.5" />
                        Open Itinerary Builder
                        <ArrowRight className="ml-auto h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
