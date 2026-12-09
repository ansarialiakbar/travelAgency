"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Inbox,
  Loader2,
  MapPin,
  MessageSquareQuote,
  Package,
} from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api";
import { ENQUIRY_STATUS_BADGE_VARIANT } from "@/lib/admin-helpers";
import type {
  DestinationRecord,
  EnquiryRecord,
  EnquiryStats,
  TestimonialRecord,
  TourPackageRecord,
} from "@/types/api";
import { useAdminUser } from "@/components/admin/admin-shell";
import { StatusBanner } from "@/components/admin/status-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function AdminOverviewPage() {
  const adminUser = useAdminUser();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<EnquiryStats | null>(null);
  const [destinationsCount, setDestinationsCount] = useState(0);
  const [packagesCount, setPackagesCount] = useState(0);
  const [testimonialsCount, setTestimonialsCount] = useState(0);
  const [recentEnquiries, setRecentEnquiries] = useState<EnquiryRecord[]>([]);

  useEffect(() => {
    if (!adminUser) return;
    let active = true;

    async function loadDashboard() {
      try {
        const [statsRes, destRes, pkgRes, testRes, enqRes] = await Promise.all([
          apiRequest<{ status: "ok"; stats: EnquiryStats }>(
            "/admin/enquiries/stats"
          ),
          apiRequest<{ status: "ok"; destinations: DestinationRecord[] }>(
            "/admin/destinations"
          ),
          apiRequest<{ status: "ok"; packages: TourPackageRecord[] }>(
            "/admin/packages"
          ),
          apiRequest<{ status: "ok"; testimonials: TestimonialRecord[] }>(
            "/admin/testimonials"
          ),
          apiRequest<{ status: "ok"; enquiries: EnquiryRecord[] }>(
            "/admin/enquiries"
          ),
        ]);

        if (!active) return;
        setStats(statsRes.stats);
        setDestinationsCount(destRes.destinations.length);
        setPackagesCount(pkgRes.packages.length);
        setTestimonialsCount(testRes.testimonials.length);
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
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-teal" />
        <span>Loading overview...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy">
          Dashboard Overview
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Monitor incoming travel enquiries and manage your destinations, tour
          packages, and agency settings.
        </p>
      </div>

      {error && <StatusBanner variant="error" message={error} />}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>New Enquiries</span>
              <Inbox className="h-4 w-4 text-teal" aria-hidden="true" />
            </CardDescription>
            <CardTitle className="text-3xl font-bold text-navy">
              {stats?.new ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {stats?.total ?? 0} total enquiries received
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Destinations</span>
              <MapPin className="h-4 w-4 text-teal" aria-hidden="true" />
            </CardDescription>
            <CardTitle className="text-3xl font-bold text-navy">
              {destinationsCount}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/destinations"
              className="inline-flex items-center gap-1 text-xs font-medium text-teal hover:underline"
            >
              Manage destinations <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Tour Packages</span>
              <Package className="h-4 w-4 text-teal" aria-hidden="true" />
            </CardDescription>
            <CardTitle className="text-3xl font-bold text-navy">
              {packagesCount}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/packages"
              className="inline-flex items-center gap-1 text-xs font-medium text-teal hover:underline"
            >
              Manage packages <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Testimonials</span>
              <MessageSquareQuote
                className="h-4 w-4 text-teal"
                aria-hidden="true"
              />
            </CardDescription>
            <CardTitle className="text-3xl font-bold text-navy">
              {testimonialsCount}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/testimonials"
              className="inline-flex items-center gap-1 text-xs font-medium text-teal hover:underline"
            >
              Manage reviews <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Enquiries</CardTitle>
            <CardDescription>
              Latest traveller requests submitted from the website.
            </CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/enquiries">View All</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recentEnquiries.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No enquiries submitted yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Traveller</TableHead>
                  <TableHead>Destination</TableHead>
                  <TableHead>Travel Date</TableHead>
                  <TableHead>Travellers</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentEnquiries.map((enquiry) => (
                  <TableRow key={enquiry.id}>
                    <TableCell>
                      <p className="font-medium text-navy">
                        {enquiry.fullName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {enquiry.mobileNumber}
                      </p>
                    </TableCell>
                    <TableCell>{enquiry.destination}</TableCell>
                    <TableCell>{enquiry.travelDate}</TableCell>
                    <TableCell>{enquiry.travellers}</TableCell>
                    <TableCell>
                      <Badge
                        variant={ENQUIRY_STATUS_BADGE_VARIANT[enquiry.status]}
                      >
                        {enquiry.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
