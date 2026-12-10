"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Loader2,
  MessageCircle,
  Search,
  Trash2,
  UserCheck,
} from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api";
import { ENQUIRY_STATUS_OPTIONS, isOwnerRole } from "@/lib/admin-helpers";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type {
  AssignableAdminRecord,
  EnquiryRecord,
  EnquiryStats,
  EnquiryStatus,
  PaginationMeta,
} from "@/types/api";
import { useAdminUser } from "@/components/admin/admin-shell";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { PageHeader } from "@/components/admin/page-header";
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

export default function AdminEnquiriesPage() {
  const adminUser = useAdminUser();
  const isOwner = isOwnerRole(adminUser?.role);
  const statusOptions = isOwner
    ? ENQUIRY_STATUS_OPTIONS
    : ENQUIRY_STATUS_OPTIONS.filter((o) => o.value !== "converted");
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [stats, setStats] = useState<EnquiryStats | null>(null);
  const [assignees, setAssignees] = useState<AssignableAdminRecord[]>([]);

  const [statusFilter, setStatusFilter] = useState<EnquiryStatus | "all">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{
    variant: "error" | "success";
    message: string;
  } | null>(null);

  // Quick update modal
  const [selected, setSelected] = useState<EnquiryRecord | null>(null);
  const [editStatus, setEditStatus] = useState<EnquiryStatus>("new");
  const [editAssignee, setEditAssignee] = useState<string>("");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<EnquiryRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchEnquiriesData = useCallback(async () => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", String(PAGE_LIMIT));
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (searchQuery.trim()) params.set("search", searchQuery.trim());
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);

    const owner = isOwnerRole(adminUser?.role);
    const [listRes, statsRes, assigneesRes] = await Promise.all([
      apiRequest<{
        status: "ok";
        enquiries: EnquiryRecord[];
        meta?: PaginationMeta;
      }>(`/admin/enquiries?${params.toString()}`),
      apiRequest<{ status: "ok"; stats: EnquiryStats }>(
        "/admin/enquiries/stats"
      ),
      owner
        ? apiRequest<{ status: "ok"; admins: AssignableAdminRecord[] }>(
            "/admin/enquiries/assignees"
          )
        : Promise.resolve({ status: "ok" as const, admins: [] }),
    ]);

    return {
      enquiries: listRes.enquiries,
      meta: listRes.meta ?? {
        page,
        limit: PAGE_LIMIT,
        total: listRes.enquiries.length,
        totalPages: 1,
      },
      stats: statsRes.stats,
      admins: assigneesRes.admins,
    };
    }, [page, statusFilter, searchQuery, dateFrom, dateTo, adminUser?.role]);

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchEnquiriesData();
      setEnquiries(data.enquiries);
      setMeta(data.meta);
      setStats(data.stats);
      setAssignees(data.admins);
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to load enquiries",
      });
    } finally {
      setLoading(false);
    }
  }, [fetchEnquiriesData]);

  useEffect(() => {
    if (!adminUser) return;
    let active = true;

    fetchEnquiriesData()
      .then((data) => {
        if (!active) return;
        setEnquiries(data.enquiries);
        setMeta(data.meta);
        setStats(data.stats);
        setAssignees(data.admins);
      })
      .catch((err) => {
        if (!active) return;
        setBanner({
          variant: "error",
          message:
            err instanceof ApiError ? err.message : "Failed to load enquiries",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [adminUser, fetchEnquiriesData]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearchQuery(searchInput);
  };

  const handleClearFilters = () => {
    setStatusFilter("all");
    setDateFrom("");
    setDateTo("");
    setSearchInput("");
    setSearchQuery("");
    setPage(1);
  };

  const openManageDialog = (enquiry: EnquiryRecord) => {
    setSelected(enquiry);
    setEditStatus(enquiry.status);
    setEditAssignee(enquiry.assignedAdminId ?? "");
    setEditNotes(enquiry.adminNotes ?? "");
    setModalError(null);
  };

  const handleSaveEnquiry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) return;

    setSaving(true);
    setModalError(null);
    try {
      await apiRequest(`/admin/enquiries/${selected.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: editStatus,
          ...(isOwner ? { assignedAdminId: editAssignee || null } : {}),
          adminNotes: editNotes.trim() || null,
        }),
      });
      setSelected(null);
      setBanner({
        variant: "success",
        message: `Updated enquiry ${selected.enquiryReference} for ${selected.fullName}.`,
      });
      await loadEnquiries();
    } catch (err) {
      setModalError(
        err instanceof ApiError ? err.message : "Failed to update enquiry"
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/admin/enquiries/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (selected?.id === deleteTarget.id) setSelected(null);
      setBanner({
        variant: "success",
        message: `Deleted enquiry ${deleteTarget.enquiryReference}.`,
      });
      setDeleteTarget(null);
      await loadEnquiries();
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to delete enquiry",
      });
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters =
    statusFilter !== "all" ||
    Boolean(searchQuery.trim()) ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enquiries CRM"
        description="Track incoming trip requests, assign travel advisors, add follow-up notes, and reply via WhatsApp."
      />

      {banner && <StatusBanner variant={banner.variant} message={banner.message} />}

      {/* Status Filter Pills */}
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
        {ENQUIRY_STATUS_OPTIONS.map((opt) => (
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
            {opt.label} ({stats ? stats[opt.value] ?? 0 : 0})
          </Button>
        ))}
      </div>

      {/* Search & Date Filters */}
      <Card>
        <CardContent className="pt-5">
          <div className="grid gap-3 lg:grid-cols-12 lg:items-end">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-2 lg:col-span-5"
            >
              <div className="w-full space-y-1">
                <Label htmlFor="enq-search" className="text-xs text-muted-foreground">
                  Search Customer, Phone, Reference, or Destination
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="enq-search"
                    placeholder="e.g. Priya, 98765, ENQ-..., Kashmir"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                  <Button type="submit" variant="outline" size="icon" aria-label="Search">
                    <Search className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </form>

            <div className="space-y-1 lg:col-span-3">
              <Label htmlFor="enq-date-from" className="text-xs text-muted-foreground">
                Received From
              </Label>
              <Input
                id="enq-date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="space-y-1 lg:col-span-3">
              <Label htmlFor="enq-date-to" className="text-xs text-muted-foreground">
                Received To
              </Label>
              <Input
                id="enq-date-to"
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="lg:col-span-1">
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  onClick={handleClearFilters}
                >
                  Reset
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Enquiries ({meta.total})</CardTitle>
          <p className="text-xs text-muted-foreground">
            Page {meta.page} of {meta.totalPages}
          </p>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-teal" />
              <span>Loading enquiries...</span>
            </div>
          ) : enquiries.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No enquiries match the selected filters.
            </p>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Reference</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Destination / Package</TableHead>
                    <TableHead>Travel Date</TableHead>
                    <TableHead>Assigned</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {enquiries.map((enquiry) => (
                    <TableRow key={enquiry.id}>
                      <TableCell className="whitespace-nowrap font-mono text-xs text-navy">
                        <Link
                          href={`/admin/enquiries/${enquiry.id}`}
                          className="font-semibold hover:text-teal hover:underline"
                        >
                          {enquiry.enquiryReference}
                        </Link>
                        <p className="font-sans text-[11px] text-muted-foreground">
                          {new Date(enquiry.createdAt).toLocaleDateString("en-IN")}
                        </p>
                      </TableCell>
                      <TableCell>
                        {enquiry.customerId ? (
                          <Link
                            href={`/admin/customers/${enquiry.customerId}`}
                            className="font-semibold text-navy hover:text-teal hover:underline"
                          >
                            {enquiry.fullName}
                          </Link>
                        ) : (
                          <p className="font-semibold text-navy">
                            {enquiry.fullName}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          +91 {enquiry.mobileNumber}
                        </p>
                        {enquiry.email && (
                          <p className="text-xs text-muted-foreground">
                            {enquiry.email}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{enquiry.destination}</p>
                        {enquiry.packageName && (
                          <p className="text-xs text-muted-foreground">
                            {enquiry.packageName}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {enquiry.travellers} travellers
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {enquiry.travelDate}
                      </TableCell>
                      <TableCell className="text-xs">
                        {enquiry.assignedAdminName ? (
                          <span className="inline-flex items-center gap-1 font-medium text-navy">
                            <UserCheck className="h-3.5 w-3.5 text-teal" />
                            {enquiry.assignedAdminName}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Unassigned</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={enquiry.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/admin/enquiries/${enquiry.id}`}>
                              <Eye className="h-3.5 w-3.5" />
                              Details
                            </Link>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openManageDialog(enquiry)}
                          >
                            Quick Edit
                          </Button>
                          <a
                            href={buildWhatsAppUrl(
                              `Hello ${enquiry.fullName}, regarding your enquiry (${enquiry.enquiryReference}) for ${enquiry.destination} on ${enquiry.travelDate}.`,
                              `91${enquiry.mobileNumber}`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Chat on WhatsApp"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-white text-teal hover:bg-teal-soft/40"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                          {isOwner && (
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => setDeleteTarget(enquiry)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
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

      {/* Quick Update Modal */}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent>
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {selected.enquiryReference} &bull; {selected.fullName}
                </DialogTitle>
                <DialogDescription>
                  Submitted on{" "}
                  {new Date(selected.createdAt).toLocaleString("en-IN")}
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={buildWhatsAppUrl(
                    `Hello ${selected.fullName}, thank you for your enquiry (${selected.enquiryReference}) with ExploreWorld Travels regarding ${selected.destination} (${selected.travelDate} for ${selected.travellers} travellers).`,
                    `91${selected.mobileNumber}`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-teal px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-dark"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Reply on WhatsApp
                  <ExternalLink className="h-3 w-3" />
                </a>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/admin/enquiries/${selected.id}`}>
                    Open Full CRM Timeline
                  </Link>
                </Button>
              </div>

              <form onSubmit={handleSaveEnquiry} className="space-y-4">
                {modalError && (
                  <StatusBanner variant="error" message={modalError} />
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="enq-status">Status</Label>
                    <select
                      id="enq-status"
                      value={editStatus}
                      onChange={(e) =>
                        setEditStatus(e.target.value as EnquiryStatus)
                      }
                      className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {statusOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {isOwner && (
                    <div className="space-y-1.5">
                      <Label htmlFor="enq-assignee">Assign Admin</Label>
                      <select
                        id="enq-assignee"
                        value={editAssignee}
                        onChange={(e) => setEditAssignee(e.target.value)}
                        className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        <option value="">Unassigned</option>
                        {assignees.map((admin) => (
                          <option key={admin.id} value={admin.id}>
                            {admin.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="enq-notes">Internal Summary Notes</Label>
                  <Textarea
                    id="enq-notes"
                    rows={3}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Record summary, quoted price, or special requirements..."
                  />
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelected(null)}
                  >
                    Close
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Save Update"
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Enquiry"
        description={
          deleteTarget
            ? `Delete enquiry ${deleteTarget.enquiryReference} from "${deleteTarget.fullName}" permanently? Note history for this enquiry will also be removed, while the linked customer profile stays intact.`
            : ""
        }
        confirmLabel="Delete Enquiry"
        destructive
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
