"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  MessageCircle,
  Search,
  Users,
} from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type { CustomerRecord, PaginationMeta } from "@/types/api";
import { useAdminUser } from "@/components/admin/admin-shell";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBanner } from "@/components/admin/status-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const PAGE_LIMIT = 15;

export default function AdminCustomersPage() {
  const adminUser = useAdminUser();
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCustomers = useCallback(async () => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(PAGE_LIMIT));
    if (searchQuery.trim()) {
      params.set("search", searchQuery.trim());
    }

    return apiRequest<{
      status: "ok";
      customers: CustomerRecord[];
      meta: PaginationMeta;
    }>(`/admin/customers?${params.toString()}`);
  }, [page, searchQuery]);

  useEffect(() => {
    if (!adminUser) return;
    let active = true;

    fetchCustomers()
      .then((res) => {
        if (!active) return;
        setError(null);
        setCustomers(res.customers);
        setMeta(res.meta);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : "Failed to load customers"
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [adminUser, fetchCustomers]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearchQuery(searchInput);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers CRM"
        description="Manage deduplicated traveller profiles, view enquiry & booking history, and maintain internal notes."
      />

      {error && <StatusBanner variant="error" message={error} />}

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <form
          onSubmit={handleSearch}
          className="flex w-full max-w-md items-center gap-2"
        >
          <Input
            placeholder="Search by customer name, phone, or email..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <Button type="submit" variant="outline" size="icon" aria-label="Search">
            <Search className="h-4 w-4" />
          </Button>
          {searchQuery && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchInput("");
                setSearchQuery("");
                setPage(1);
              }}
            >
              Reset
            </Button>
          )}
        </form>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Customers ({meta.total})</CardTitle>
          <p className="text-xs text-muted-foreground">
            Page {meta.page} of {meta.totalPages}
          </p>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-teal" />
              <span>Loading customers...</span>
            </div>
          ) : customers.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No matching customers found"
              description="Customer records are created automatically when travellers submit public enquiries."
              action={
                <Button asChild variant="outline">
                  <Link href="/admin/enquiries">View Enquiries CRM</Link>
                </Button>
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Traveller</TableHead>
                    <TableHead>Phone &amp; Email</TableHead>
                    <TableHead>Enquiries</TableHead>
                    <TableHead>Bookings</TableHead>
                    <TableHead>Last Activity</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customers.map((customer) => (
                    <TableRow key={customer.id}>
                      <TableCell>
                        <Link
                          href={`/admin/customers/${customer.id}`}
                          className="font-semibold text-navy hover:text-teal hover:underline"
                        >
                          {customer.fullName}
                        </Link>
                        {customer.internalNotes && (
                          <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-muted-foreground">
                            Note: {customer.internalNotes}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <p className="text-sm font-medium text-navy">
                          +91 {customer.phone}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {customer.email ?? "No email recorded"}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {customer.enquiryCount}{" "}
                          {customer.enquiryCount === 1 ? "Enquiry" : "Enquiries"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            customer.bookingCount > 0 ? "success" : "outline"
                          }
                        >
                          {customer.bookingCount}{" "}
                          {customer.bookingCount === 1 ? "Booking" : "Bookings"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {customer.lastEnquiryAt
                          ? new Date(customer.lastEnquiryAt).toLocaleDateString(
                              "en-IN"
                            )
                          : new Date(customer.createdAt).toLocaleDateString(
                              "en-IN"
                            )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/admin/customers/${customer.id}`}>
                              <Eye className="h-3.5 w-3.5" />
                              Profile
                            </Link>
                          </Button>
                          <a
                            href={buildWhatsAppUrl(
                              `Hello ${customer.fullName}, greeting from ExploreWorld Travels!`,
                              `91${customer.phone}`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Message on WhatsApp"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-white text-teal hover:bg-teal-soft/40"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {meta.totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                  <p className="text-xs text-muted-foreground">
                    Showing page {meta.page} of {meta.totalPages} ({meta.total}{" "}
                    total)
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={meta.page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Prev
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={meta.page >= meta.totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(meta.totalPages, p + 1))
                      }
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
