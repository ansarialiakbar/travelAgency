"use client";

import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function AdminBookingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Bookings"
        description="Track confirmed trips, travel dates, payment statuses, and booking references."
      />

      <Card>
        <CardContent className="pt-6">
          <EmptyState
            icon={CalendarCheck}
            title="Bookings Module Ready for API Integration"
            description="The PostgreSQL bookings and payments tables are migrated and protected. Booking management endpoints and UI will connect here."
            action={
              <Button asChild variant="outline">
                <Link href="/admin/dashboard">Back to Dashboard</Link>
              </Button>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
