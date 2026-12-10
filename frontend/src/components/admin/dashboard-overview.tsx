"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  Inbox,
  MapPin,
  Package,
  Sparkles,
} from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api";
import type {
  BookingStats,
  DestinationRecord,
  EnquiryRecord,
  EnquiryStats,
  TourPackageRecord,
} from "@/types/api";
import { useAdminUser } from "@/components/admin/admin-shell";
import { DataTable, type DataTableColumn } from "@/components/admin/data-table";
import { LoadingState } from "@/components/admin/loading-state";
import { PageHeader } from "@/components/admin/page-header";
import { StatCard } from "@/components/admin/stat-card";
import { StatusBadge } from "@/components/admin/status-badge";
import { StatusBanner } from "@/components/admin/status-banner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const RECENT_ENQUIRY_COLUMNS: DataTableColumn<EnquiryRecord>[] = [
  {
    key: "traveller",
    header: "Traveller",
    render: (enquiry) => (
      <div>
        <p className="font-medium text-navy">{enquiry.fullName}</p>
        <p className="text-xs text-muted-foreground">+91 {enquiry.mobileNumber}</p>
      </div>
    ),
  },
  {
    key: "destination",
    header: "Destination",
    render: (enquiry) => enquiry.destination,
  },
  {
    key: "travelDate",
    header: "Travel Date",
    render: (enquiry) => enquiry.travelDate,
  },
  {
    key: "travellers",
    header: "Guests",
    render: (enquiry) => enquiry.travellers,
  },
  {
    key: "status",
    header: "Status",
    render: (enquiry) => <StatusBadge status={enquiry.status} />,
  },
];

export function AdminDashboardOverview() {
  const adminUser = useAdminUser();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<EnquiryStats | null>(null);
  const [bookingStats, setBookingStats] = useState<BookingStats | null>(null);
  const [destinations, setDestinations] = useState<DestinationRecord[]>([]);
  const [packages, setPackages] = useState<TourPackageRecord[]>([]);
  const [recentEnquiries, setRecentEnquiries] = useState<EnquiryRecord[]>([]);

  useEffect(() => {
    if (!adminUser) return;
    let active = true;

    async function loadDashboard() {
      try {
        const [statsRes, bookingStatsRes, destRes, pkgRes, enqRes] = await Promise.all([
          apiRequest<{ status: "ok"; stats: EnquiryStats }>(
            "/admin/enquiries/stats"
          ),
          apiRequest<{ status: "ok"; stats: BookingStats }>(
            "/admin/bookings/stats"
          ),
          apiRequest<{ status: "ok"; destinations: DestinationRecord[] }>(
            "/admin/destinations"
          ),
          apiRequest<{ status: "ok"; packages: TourPackageRecord[] }>(
            "/admin/packages"
          ),
          apiRequest<{ status: "ok"; enquiries: EnquiryRecord[] }>(
            "/admin/enquiries"
          ),
        ]);

        if (!active) return;
        setStats(statsRes.stats);
        setBookingStats(bookingStatsRes.stats);
        setDestinations(destRes.destinations);
        setPackages(pkgRes.packages);
        setRecentEnquiries(enqRes.enquiries.slice(0, 5));
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Failed to load dashboard overview"
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [adminUser]);

  if (loading) {
    return <LoadingState label="Loading dashboard metrics..." rows={5} />;
  }

  const publishedPackagesCount = packages.filter(
    (pkg) => pkg.isActive && (pkg.isPublished ?? pkg.isActive)
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard Overview"
        description="Live summary of your travel catalog, customer enquiries, and operational status."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/enquiries">Open Enquiries Inbox</Link>
          </Button>
        }
      />

      {error && <StatusBanner variant="error" message={error} />}

      {/* 6 Overview Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Packages"
          value={packages.length}
          href="/admin/packages"
          linkLabel="View packages"
          icon={Package}
        />
        <StatCard
          title="Published Packages"
          value={publishedPackagesCount}
          subtitle={`${packages.length - publishedPackagesCount} draft or hidden`}
          icon={CheckCircle2}
        />
        <StatCard
          title="Total Destinations"
          value={destinations.length}
          href="/admin/destinations"
          linkLabel="Manage destinations"
          icon={MapPin}
        />
        <StatCard
          title="Total Enquiries"
          value={stats?.total ?? 0}
          href="/admin/enquiries"
          linkLabel="View all enquiries"
          icon={Inbox}
        />
        <StatCard
          title="New Enquiries"
          value={stats?.new ?? 0}
          subtitle="Awaiting initial response"
          icon={Sparkles}
        />
        <StatCard
          title="Confirmed Bookings"
          value={bookingStats?.confirmed ?? 0}
          subtitle={`${bookingStats?.pending ?? 0} pending • ${bookingStats?.total ?? 0} total`}
          href="/admin/bookings"
          linkLabel="Open bookings"
          icon={CalendarCheck}
        />
      </div>

      {/* Middle Row: Monthly Enquiry Chart Placeholder + Popular Destinations */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-teal" aria-hidden="true" />
              Monthly Enquiries
            </CardTitle>
            <CardDescription>
              Monthly enquiry trend visualization will populate once the
              analytics aggregation endpoint is connected.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-canvas p-6 text-center">
              <BarChart3
                className="h-8 w-8 text-muted-foreground/60"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-semibold text-navy">
                Monthly Enquiry Chart Placeholder
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                No synthetic chart figures are displayed. Connect the monthly
                analytics endpoint to render live enquiry volume here.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Popular Destinations</CardTitle>
              <CardDescription>
                Destinations currently stored in PostgreSQL.
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/destinations">Manage</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {destinations.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No destinations found.
              </p>
            ) : (
              <ul className="space-y-3">
                {destinations.slice(0, 4).map((dest) => (
                  <li
                    key={dest.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-canvas p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={dest.imageUrl}
                        alt={dest.imageAlt}
                        className="h-10 w-12 shrink-0 rounded-md object-cover border border-border"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-navy">
                          {dest.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {dest.country} &bull; {dest.startingPriceLabel}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      status={dest.isActive ? "published" : "hidden"}
                    />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Recent Enquiries Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Enquiries</CardTitle>
            <CardDescription>
              Latest traveller requests submitted from the public website.
            </CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/enquiries">View All</Link>
          </Button>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={RECENT_ENQUIRY_COLUMNS}
            data={recentEnquiries}
            rowKey={(enquiry) => enquiry.id}
            emptyTitle="No enquiries yet"
            emptyDescription="New trip enquiries submitted from the public website will appear here."
          />
        </CardContent>
      </Card>
    </div>
  );
}
