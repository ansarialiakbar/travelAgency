"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import {
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Plus,
  Search,
} from "lucide-react";
import { z } from "zod";
import { ApiError, apiRequest } from "@/lib/api";
import { BOOKING_STATUS_OPTIONS } from "@/lib/admin-helpers";
import type {
  BookingRecord,
  BookingStats,
  BookingStatus,
  CustomerRecord,
  EnquiryRecord,
  PaginationMeta,
  TourPackageRecord,
} from "@/types/api";
import { useAdminUser } from "@/components/admin/admin-shell";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { StatCard } from "@/components/admin/stat-card";
import { StatusBadge } from "@/components/admin/status-badge";
import { StatusBanner } from "@/components/admin/status-banner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

const PAGE_LIMIT = 15;

const createBookingFormSchema = z
  .object({
    enquiryId: z.string().nullable().optional(),
    customerId: z.string().uuid("Please select a customer."),
    packageId: z.string().uuid("Please select a tour package."),
    travelStartDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid travel start date."),
    travelEndDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid travel end date."),
    travellers: z.coerce
      .number()
      .int()
      .min(1, "At least 1 traveller is required.")
      .max(500),
    agreedTotalAmount: z.coerce
      .number()
      .min(0, "Agreed total amount cannot be negative."),
    currency: z.string().trim().min(3).max(10),
    status: z.enum(["pending", "confirmed", "completed", "cancelled"]),
    notes: z.string().trim().nullable().optional(),
  })
  .refine((d) => d.travelEndDate >= d.travelStartDate, {
    message: "Travel end date cannot be before travel start date.",
    path: ["travelEndDate"],
  });

interface BookingFormState {
  enquiryId: string;
  customerId: string;
  packageId: string;
  travelStartDate: string;
  travelEndDate: string;
  travellers: string;
  agreedTotalAmount: string;
  currency: string;
  status: BookingStatus;
  notes: string;
}

const EMPTY_FORM: BookingFormState = {
  enquiryId: "",
  customerId: "",
  packageId: "",
  travelStartDate: "",
  travelEndDate: "",
  travellers: "2",
  agreedTotalAmount: "",
  currency: "INR",
  status: "pending",
  notes: "",
};

function addDaysIso(startIso: string, nights: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startIso)) return startIso;
  const date = new Date(`${startIso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + Math.max(0, nights));
  return date.toISOString().slice(0, 10);
}

function AdminBookingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEnquiryId = searchParams?.get("enquiryId") ?? "";
  const adminUser = useAdminUser();

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [stats, setStats] = useState<BookingStats | null>(null);

  // Reference options for Create Booking form
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [packages, setPackages] = useState<TourPackageRecord[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);

  const [statusFilter, setStatusFilter] = useState<BookingStatus | "all">("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{
    variant: "error" | "success";
    message: string;
  } | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [prefilledEnquiryHandled, setPrefilledEnquiryHandled] = useState(false);
  const [form, setForm] = useState<BookingFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const fetchBookingsData = useCallback(async () => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(PAGE_LIMIT));
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (searchQuery.trim()) params.set("search", searchQuery.trim());

    const [listRes, statsRes, custRes, pkgRes, enqRes] = await Promise.all([
      apiRequest<{
        status: "ok";
        bookings: BookingRecord[];
        meta: PaginationMeta;
      }>(`/admin/bookings?${params.toString()}`),
      apiRequest<{ status: "ok"; stats: BookingStats }>(
        "/admin/bookings/stats"
      ),
      apiRequest<{ status: "ok"; customers: CustomerRecord[] }>(
        "/admin/customers?limit=100"
      ),
      apiRequest<{ status: "ok"; packages: TourPackageRecord[] }>(
        "/admin/packages?limit=100"
      ),
      apiRequest<{ status: "ok"; enquiries: EnquiryRecord[] }>(
        "/admin/enquiries?limit=100"
      ),
    ]);

    return {
      bookings: listRes.bookings,
      meta: listRes.meta,
      stats: statsRes.stats,
      customers: custRes.customers,
      packages: pkgRes.packages,
      enquiries: enqRes.enquiries,
    };
  }, [page, statusFilter, searchQuery]);

  const applyPrefillFromEnquiry = useCallback(
    (
      enquiryId: string,
      enqList: EnquiryRecord[],
      pkgList: TourPackageRecord[]
    ) => {
      const enq = enqList.find((item) => item.id === enquiryId);
      if (!enq) return;
      const pkg = pkgList.find((p) => p.id === enq.packageId);
      const nights = pkg ? Math.max(0, pkg.durationNights ?? 3) : 3;
      const endDate = addDaysIso(enq.travelDate, nights);
      const suggestedAmount = pkg
        ? String(Math.round((pkg.pricePerPerson ?? pkg.startingPrice) * enq.travellers))
        : "";

      setForm({
        enquiryId: enq.id,
        customerId: enq.customerId ?? "",
        packageId: enq.packageId ?? "",
        travelStartDate: enq.travelDate,
        travelEndDate: endDate,
        travellers: String(enq.travellers),
        agreedTotalAmount: suggestedAmount,
        currency: pkg?.currency ?? "INR",
        status: "pending",
        notes: enq.message ? `Converted from ${enq.enquiryReference}: ${enq.message}` : `Converted from ${enq.enquiryReference}`,
      });
    },
    []
  );

  useEffect(() => {
    if (!adminUser) return;
    let active = true;

    fetchBookingsData()
      .then((data) => {
        if (!active) return;
        setBookings(data.bookings);
        setMeta(data.meta);
        setStats(data.stats);
        setCustomers(data.customers);
        setPackages(data.packages);
        setEnquiries(data.enquiries);

        if (initialEnquiryId && !prefilledEnquiryHandled) {
          applyPrefillFromEnquiry(
            initialEnquiryId,
            data.enquiries,
            data.packages
          );
          setPrefilledEnquiryHandled(true);
          setDialogOpen(true);
        }
      })
      .catch((err) => {
        if (!active) return;
        setBanner({
          variant: "error",
          message:
            err instanceof ApiError ? err.message : "Failed to load bookings",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    adminUser,
    fetchBookingsData,
    initialEnquiryId,
    prefilledEnquiryHandled,
    applyPrefillFromEnquiry,
  ]);

  const reloadBookings = async () => {
    setLoading(true);
    try {
      const data = await fetchBookingsData();
      setBookings(data.bookings);
      setMeta(data.meta);
      setStats(data.stats);
      setCustomers(data.customers);
      setPackages(data.packages);
      setEnquiries(data.enquiries);
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to refresh bookings",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEnquirySelect = (enquiryId: string) => {
    if (!enquiryId) {
      setForm((prev) => ({ ...prev, enquiryId: "" }));
      return;
    }
    applyPrefillFromEnquiry(enquiryId, enquiries, packages);
  };

  const handlePackageSelect = (packageId: string) => {
    const pkg = packages.find((p) => p.id === packageId);
    setForm((prev) => {
      const travellersCount = Math.max(1, Number(prev.travellers) || 1);
      const nextEndDate =
        prev.travelStartDate && pkg
          ? addDaysIso(prev.travelStartDate, Math.max(0, pkg.durationNights ?? 3))
          : prev.travelEndDate;
      const suggestedAmount =
        !prev.agreedTotalAmount && pkg
          ? String(Math.round((pkg.pricePerPerson ?? pkg.startingPrice) * travellersCount))
          : prev.agreedTotalAmount;

      return {
        ...prev,
        packageId,
        currency: pkg?.currency ?? prev.currency,
        travelEndDate: nextEndDate,
        agreedTotalAmount: suggestedAmount,
      };
    });
  };

  const handleCreateBooking = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const parsed = createBookingFormSchema.safeParse({
      enquiryId: form.enquiryId || null,
      customerId: form.customerId,
      packageId: form.packageId,
      travelStartDate: form.travelStartDate,
      travelEndDate: form.travelEndDate,
      travellers: form.travellers,
      agreedTotalAmount: form.agreedTotalAmount,
      currency: form.currency,
      status: form.status,
      notes: form.notes.trim() || null,
    });

    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Please complete all required fields."
      );
      return;
    }

    setCreating(true);
    try {
      const res = await apiRequest<{ status: "ok"; booking: BookingRecord }>(
        "/admin/bookings",
        {
          method: "POST",
          body: JSON.stringify(parsed.data),
        }
      );

      setDialogOpen(false);
      setForm(EMPTY_FORM);
      setBanner({
        variant: "success",
        message: `Booking ${res.booking.bookingReference} created for ${res.booking.customerName}.`,
      });
      if (initialEnquiryId) {
        router.replace("/admin/bookings");
      }
      await reloadBookings();
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Failed to create booking"
      );
    } finally {
      setCreating(false);
    }
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearchQuery(searchInput);
  };

  const openCreateModal = () => {
    setForm(EMPTY_FORM);
    setFormError(null);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bookings & Payments"
        description="Convert confirmed customer enquiries into bookings and track agreed totals, payments, and remaining balances."
        actions={
          <Button type="button" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            New Booking
          </Button>
        }
      />

      {banner && <StatusBanner variant={banner.variant} message={banner.message} />}

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Bookings"
          value={stats?.total ?? 0}
          subtitle={`${stats?.pending ?? 0} pending confirmation`}
          icon={CalendarCheck}
        />
        <StatCard
          title="Confirmed Trips"
          value={stats?.confirmed ?? 0}
          subtitle={`${stats?.completed ?? 0} completed`}
          icon={CalendarCheck}
        />
        <StatCard
          title="Total Agreed"
          value={`INR ${(stats?.totalAgreedAmount ?? 0).toLocaleString("en-IN")}`}
          subtitle="Excludes cancelled bookings"
          icon={CalendarCheck}
        />
        <StatCard
          title="Total Collected"
          value={`INR ${(stats?.totalCollectedAmount ?? 0).toLocaleString("en-IN")}`}
          subtitle={`Outstanding: INR ${Math.max(
            0,
            (stats?.totalAgreedAmount ?? 0) - (stats?.totalCollectedAmount ?? 0)
          ).toLocaleString("en-IN")}`}
          icon={CalendarCheck}
        />
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={statusFilter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setStatusFilter("all");
              setPage(1);
            }}
          >
            All ({stats?.total ?? 0})
          </Button>
          {BOOKING_STATUS_OPTIONS.map((opt) => (
            <Button
              key={opt.value}
              type="button"
              variant={statusFilter === opt.value ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setStatusFilter(opt.value);
                setPage(1);
              }}
            >
              {opt.label.replace(" Confirmation", "")} (
              {stats ? stats[opt.value] ?? 0 : 0})
            </Button>
          ))}
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="flex w-full max-w-sm items-center gap-2"
        >
          <Input
            placeholder="Search ref (EWT-...), customer, package..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <Button type="submit" variant="outline" size="icon" aria-label="Search">
            <Search className="h-4 w-4" />
          </Button>
        </form>
      </div>

      {/* Bookings Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Bookings ({meta.total})</CardTitle>
          <p className="text-xs text-muted-foreground">
            Page {meta.page} of {meta.totalPages}
          </p>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-teal" />
              <span>Loading bookings...</span>
            </div>
          ) : bookings.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="No bookings found"
              description="Convert an existing customer enquiry into a booking or create a new booking directly."
              action={
                <Button type="button" onClick={openCreateModal}>
                  <Plus className="h-4 w-4" />
                  Create First Booking
                </Button>
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Booking Ref</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Package</TableHead>
                    <TableHead>Travel Dates</TableHead>
                    <TableHead>Guests</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Paid</TableHead>
                    <TableHead>Remaining</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bookings.map((booking) => (
                    <TableRow key={booking.id}>
                      <TableCell className="whitespace-nowrap font-mono text-xs font-semibold text-navy">
                        <Link
                          href={`/admin/bookings/${booking.id}`}
                          className="hover:text-teal hover:underline"
                        >
                          {booking.bookingReference}
                        </Link>
                        {booking.enquiryReference && (
                          <p className="font-sans text-[11px] font-normal text-muted-foreground">
                            From {booking.enquiryReference}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/admin/customers/${booking.customerId}`}
                          className="font-semibold text-navy hover:text-teal hover:underline"
                        >
                          {booking.customerName}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          +91 {booking.customerPhone}
                        </p>
                      </TableCell>
                      <TableCell className="max-w-[180px]">
                        <p className="truncate font-medium text-navy">
                          {booking.packageName}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs">
                        <p>{booking.travelStartDate}</p>
                        <p className="text-muted-foreground">
                          to {booking.travelEndDate}
                        </p>
                      </TableCell>
                      <TableCell>{booking.travellers}</TableCell>
                      <TableCell className="whitespace-nowrap font-medium">
                        {booking.currency}{" "}
                        {booking.agreedTotalAmount.toLocaleString("en-IN")}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-emerald-700 font-medium">
                        {booking.currency}{" "}
                        {booking.amountPaid.toLocaleString("en-IN")}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-semibold text-navy">
                        {booking.currency}{" "}
                        {booking.remainingAmount.toLocaleString("en-IN")}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={booking.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/admin/bookings/${booking.id}`}>
                            <Eye className="h-3.5 w-3.5" />
                            Manage
                          </Link>
                        </Button>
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

      {/* Create Booking Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create New Booking</DialogTitle>
            <DialogDescription>
              Bookings default to <strong>Pending Confirmation</strong> unless explicitly marked Confirmed after customer agreement.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateBooking} className="space-y-4">
            {formError && <StatusBanner variant="error" message={formError} />}

            <div className="space-y-1.5">
              <Label htmlFor="bk-enquiry">
                Convert Originating Enquiry (Optional)
              </Label>
              <select
                id="bk-enquiry"
                value={form.enquiryId}
                onChange={(e) => handleEnquirySelect(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
              >
                <option value="">Direct booking (no enquiry link)</option>
                {enquiries.map((enq) => (
                  <option key={enq.id} value={enq.id}>
                    {enq.enquiryReference} — {enq.fullName} ({enq.destination},{" "}
                    {enq.travelDate})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="bk-customer">Customer *</Label>
                <select
                  id="bk-customer"
                  value={form.customerId}
                  onChange={(e) =>
                    setForm({ ...form, customerId: e.target.value })
                  }
                  required
                  className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <option value="">Select customer...</option>
                  {customers.map((cust) => (
                    <option key={cust.id} value={cust.id}>
                      {cust.fullName} (+91 {cust.phone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bk-package">Tour Package *</Label>
                <select
                  id="bk-package"
                  value={form.packageId}
                  onChange={(e) => handlePackageSelect(e.target.value)}
                  required
                  className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <option value="">Select package...</option>
                  {packages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.title ?? pkg.name} ({pkg.currency ?? "INR"}{" "}
                      {(pkg.pricePerPerson ?? pkg.startingPrice).toLocaleString(
                        "en-IN"
                      )}
                      )
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bk-start">Travel Start Date *</Label>
                <Input
                  id="bk-start"
                  type="date"
                  value={form.travelStartDate}
                  onChange={(e) =>
                    setForm({ ...form, travelStartDate: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bk-end">Travel End Date *</Label>
                <Input
                  id="bk-end"
                  type="date"
                  value={form.travelEndDate}
                  onChange={(e) =>
                    setForm({ ...form, travelEndDate: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bk-travellers">Number of Travellers *</Label>
                <Input
                  id="bk-travellers"
                  type="number"
                  min={1}
                  max={500}
                  value={form.travellers}
                  onChange={(e) =>
                    setForm({ ...form, travellers: e.target.value })
                  }
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2 space-y-1.5">
                  <Label htmlFor="bk-amount">Agreed Total Amount *</Label>
                  <Input
                    id="bk-amount"
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.agreedTotalAmount}
                    onChange={(e) =>
                      setForm({ ...form, agreedTotalAmount: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bk-currency">Currency</Label>
                  <Input
                    id="bk-currency"
                    value={form.currency}
                    onChange={(e) =>
                      setForm({ ...form, currency: e.target.value.toUpperCase() })
                    }
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="bk-status">Initial Status</Label>
                <select
                  id="bk-status"
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as BookingStatus })
                  }
                  className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {BOOKING_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bk-notes">Booking Notes</Label>
              <Textarea
                id="bk-notes"
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Agreed hotels, room sharing, advance terms, or flight inclusions..."
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={creating}>
                {creating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating Booking...
                  </>
                ) : (
                  "Create Booking"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminBookingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-teal" />
          <span>Loading bookings...</span>
        </div>
      }
    >
      <AdminBookingsContent />
    </Suspense>
  );
}
