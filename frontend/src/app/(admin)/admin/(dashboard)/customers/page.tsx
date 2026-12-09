"use client";

import Link from "next/link";
import { Users } from "lucide-react";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function AdminCustomersPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Manage traveller profiles, contact history, and internal notes."
      />

      <Card>
        <CardContent className="pt-6">
          <EmptyState
            icon={Users}
            title="Customers Module Ready for API Integration"
            description="The PostgreSQL customers table is migrated and ready. Customer CRM endpoints and listing UI will connect here in the next phase."
            action={
              <Button asChild variant="outline">
                <Link href="/admin/enquiries">View Enquiries Inbox</Link>
              </Button>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
