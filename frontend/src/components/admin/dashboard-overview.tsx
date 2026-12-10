"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  Inbox,
  MapPin,
  Package,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ApiError, apiRequest } from "@/lib/api";
import { isOwnerRole } from "@/lib/admin-helpers";
import type {
  DashboardAnalytics,
  EnquiryStats,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type RecentEnquiryRow = DashboardAnalytics["recentEnquiries"][number];
type RecentBookingRow = DashboardAnalytics["recentBookings"][number];

const RECENT_ENQUIRY_COLUMNS: DataTableColumn<RecentEnquiryRow>[] = [
  {
    key: "traveller",
    header: "Traveller",
    render: (enquiry) => (
      <Link
        href={`/admin/enquiries/${enquiry.id}`}
        className="block hover:text-teal"
      >
        <p className="font-medium text-navy">{enquiry.fullName}</p>
        <p className="text-xs text-muted-foreground">
          {enquiry.enquiryReference} &bull; +91 {enquiry.mobileNumber}
        </p>
      </Link>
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
    key: "status",
    header: "Status",
    render: (enquiry) => <StatusBadge status={enquiry.status} />,
  },
];

const RECENT_BOOKING_COLUMNS: DataTableColumn<RecentBookingRow>[] = [
  {
    key: "reference",
    header: "Reference",
    render: (booking) => (
      <Link
        href={`/admin/bookings/${booking.id}`}
        className="font-mono text-xs font-semibold text-navy hover:text-teal hover:underline"
      >
        {booking.bookingReference}
      </Link>
    ),
  },
  {
    key: "customer",
    header: "Customer",
    render: (booking) => (
      <div>
        <p className="font-medium text-navy">{booking.customerName}</p>
        <p className="max-w-[160px] truncate text-xs text-muted-foreground">
          {booking.packageName}
        </p>
      </div>
    ),
  },
  {
    key: "amount",
    header: "Agreed Total",
    render: (booking) =>
      `${booking.currency} ${booking.agreedTotalAmount.toLocaleString("en-IN")}`,
  },
  {
    key: "status",
    header: "Status",
    render: (booking) => <StatusBadge status={booking.status} />,
  },
];

export function AdminDashboardOverview() {
  const adminUser = useAdminUser();
  const isOwner = isOwnerRole(adminUser?.role);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [staffStats, setStaffStats] = useState<EnquiryStats | null>(null);

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [appliedDateFrom, setAppliedDateFrom] = useState("");
  const [appliedDateTo, setAppliedDateTo] = useState("");

  const fetchOverview = useCallback(async () => {
    if (!adminUser) return null;
    if (isOwnerRole(adminUser.role)) {
      const params = new URLSearchParams({ months: "6" });
      if (appliedDateFrom) params.set("dateFrom", appliedDateFrom);
      if (appliedDateTo) params.set("dateTo", appliedDateTo);
      const res = await apiRequest<{
        status: "ok";
        analytics: DashboardAnalytics;
      }>(`/admin/analytics?${params.toString()}`);
      return { kind: "owner" as const, analytics: res.analytics };
    }

    const statsRes = await apiRequest<{ status: "ok"; stats: EnquiryStats }>(
      "/admin/enquiries/stats"
    );
    return { kind: "staff" as const, stats: statsRes.stats };
  }, [adminUser, appliedDateFrom, appliedDateTo]);

  useEffect(() => {
    if (!adminUser) return;
    let active = true;

    fetchOverview()
      .then((res) => {
        if (!active || !res) return;
        setError(null);
        if (res.kind === "owner") {
          setAnalytics(res.analytics);
        } else {
          setStaffStats(res.stats);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Failed to load dashboard overview"
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [adminUser, fetchOverview]);

  if (loading) {
    return <LoadingState label="Loading live dashboard analytics..." rows={5} />;
  }

  // Staff workspace summary
  if (!isOwner) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Staff Workspace"
          description="View your assigned customer enquiries, update follow-up statuses, and add notes."
          actions={
            <Button asChild size="sm">
              <Link href="/admin/enquiries">Open My Assigned Enquiries</Link>
            </Button>
          }
        />
        {error && <StatusBanner variant="error" message={error} />}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Assigned Enquiries"
            value={staffStats?.total ?? 0}
            href="/admin/enquiries"
            linkLabel="View assigned"
            icon={Inbox}
          />
          <StatCard
            title="New Assigned"
            value={staffStats?.new ?? 0}
            subtitle="Needs first contact"
            icon={Sparkles}
          />
          <StatCard
            title="Follow-up"
            value={staffStats?.follow_up ?? 0}
            subtitle="Active conversations"
            icon={TrendingUp}
          />
          <StatCard
            title="Quoted"
            value={staffStats?.quoted ?? 0}
            subtitle="Awaiting confirmation"
            icon={CheckCircle2}
          />
        </div>
      </div>
    );
  }

  const ov = analytics?.overview;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard Analytics"
        description="Live PostgreSQL metrics covering packages, customers, enquiry pipeline, bookings, and monthly trends."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/enquiries">Open Enquiries Inbox</Link>
          </Button>
        }
      />

      {error && <StatusBanner variant="error" message={error} />}

      {/* Date Filter Bar */}
      <Card>
        <CardContent className="pt-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setAppliedDateFrom(dateFrom);
              setAppliedDateTo(dateTo);
            }}
            className="flex flex-wrap items-end gap-3"
          >
            <div className="space-y-1">
              <Label htmlFor="analytics-from" className="text-xs text-muted-foreground">
                Analytics From
              </Label>
              <Input
                id="analytics-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-44"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="analytics-to" className="text-xs text-muted-foreground">
                Analytics To
              </Label>
              <Input
                id="analytics-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-44"
              />
            </div>
            <Button type="submit" size="sm">
              Apply Date Filter
            </Button>
            {(appliedDateFrom || appliedDateTo) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDateFrom("");
                  setDateTo("");
                  setAppliedDateFrom("");
                  setAppliedDateTo("");
                }}
              >
                Reset
              </Button>
            )}
          </form>
        </CardContent>
      </Card>

      {/* 8 Overview Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Packages"
          value={ov?.totalPackages ?? 0}
          subtitle={`${ov?.publishedPackages ?? 0} published`}
          href="/admin/packages"
          linkLabel="Manage packages"
          icon={Package}
        />
        <StatCard
          title="Published Packages"
          value={ov?.publishedPackages ?? 0}
          subtitle="Live on public website"
          icon={CheckCircle2}
        />
        <StatCard
          title="Total Destinations"
          value={ov?.totalDestinations ?? 0}
          href="/admin/destinations"
          linkLabel="Manage destinations"
          icon={MapPin}
        />
        <StatCard
          title="Total Customers"
          value={ov?.totalCustomers ?? 0}
          href="/admin/customers"
          linkLabel="Open Customer CRM"
          icon={Users}
        />
        <StatCard
          title="Total Enquiries"
          value={ov?.totalEnquiries ?? 0}
          href="/admin/enquiries"
          linkLabel="View enquiries"
          icon={Inbox}
        />
        <StatCard
          title="New Enquiries"
          value={ov?.newEnquiries ?? 0}
          subtitle="Awaiting initial response"
          icon={Sparkles}
        />
        <StatCard
          title="Converted Enquiries"
          value={ov?.convertedEnquiries ?? 0}
          subtitle="Converted into bookings"
          icon={TrendingUp}
        />
        <StatCard
          title="Confirmed Bookings"
          value={ov?.confirmedBookings ?? 0}
          subtitle={`Agreed total: INR ${(ov?.totalAgreedRevenue ?? 0).toLocaleString("en-IN")}`}
          href="/admin/bookings"
          linkLabel="Manage bookings"
          icon={CalendarCheck}
        />
      </div>

      {/* Middle Row: Recharts Monthly Enquiry & Booking Trends + Popular Destinations */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-teal" aria-hidden="true" />
              Monthly Enquiry &amp; Booking Trends
            </CardTitle>
            <CardDescription>
              Database-aggregated enquiries vs. bookings across the selected period.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={analytics?.monthlyTrends ?? []}
                  margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="enquiries"
                    name="Enquiries"
                    stroke="#0D9488"
                    fill="#99F6E4"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="bookings"
                    name="Bookings"
                    stroke="#0F1E36"
                    fill="#CBD5E1"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Popular Destinations</CardTitle>
              <CardDescription>
                Ranked by real customer enquiries and linked packages.
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/destinations">Manage</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {!analytics || analytics.popularDestinations.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No destinations found.
              </p>
            ) : (
              <ul className="space-y-3">
                {analytics.popularDestinations.slice(0, 5).map((dest) => (
                  <li
                    key={dest.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-canvas p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={dest.imageUrl}
                        alt={dest.name}
                        className="h-10 w-12 shrink-0 rounded-md border border-border object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-navy">
                          {dest.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {dest.enquiryCount} enquiries &bull; {dest.packageCount} packages
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      status={dest.isPublished ? "published" : "hidden"}
                    />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Recent Enquiries & Recent Bookings */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Enquiries</CardTitle>
              <CardDescription>
                Latest trip enquiries submitted online.
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/enquiries">View All</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={RECENT_ENQUIRY_COLUMNS}
              data={analytics?.recentEnquiries ?? []}
              rowKey={(enquiry) => enquiry.id}
              emptyTitle="No enquiries yet"
              emptyDescription="New trip enquiries will appear here."
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Bookings</CardTitle>
              <CardDescription>
                Latest confirmed or pending customer bookings.
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/bookings">View All</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={RECENT_BOOKING_COLUMNS}
              data={analytics?.recentBookings ?? []}
              rowKey={(booking) => booking.id}
              emptyTitle="No bookings yet"
              emptyDescription="Converted or created bookings will appear here."
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
