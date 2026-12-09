"use client";

import Link from "next/link";
import { Route } from "lucide-react";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function AdminItinerariesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Itineraries"
        description="Dedicated view for day-by-day tour itinerary templates across packages."
      />

      <Card>
        <CardContent className="pt-6">
          <EmptyState
            icon={Route}
            title="Itineraries View"
            description="Day-by-day package itineraries are currently editable inside each package under Tour Packages. A dedicated itinerary manager can be connected here next."
            action={
              <Button asChild>
                <Link href="/admin/packages">Open Tour Packages</Link>
              </Button>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
