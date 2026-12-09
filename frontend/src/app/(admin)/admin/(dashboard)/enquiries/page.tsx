"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ExternalLink,
  Loader2,
  MessageCircle,
  Search,
  Trash2,
} from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api";
import {
  ENQUIRY_STATUS_BADGE_VARIANT,
  ENQUIRY_STATUS_OPTIONS,
} from "@/lib/admin-helpers";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type {
  EnquiryRecord,
  EnquiryStats,
  EnquiryStatus,
} from "@/types/api";
import { useAdminUser } from "@/components/admin/admin-shell";
import { StatusBanner } from "@/components/admin/status-banner";
import { Badge } from "@/components/ui/badge";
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

export default function AdminEnquiriesPage() {
  const adminUser = useAdminUser();
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [stats, setStats] = useState<EnquiryStats | null>(null);
  const [statusFilter, setStatusFilter] = useState<EnquiryStatus | "all">("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{
    variant: "error" | "success";
    message: string;
  } | null>(null);

  const [selected, setSelected] = useState<EnquiryRecord | null>(null);
  const [editStatus, setEditStatus] = useState<EnquiryStatus>("new");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const fetchEnquiriesData = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (searchQuery.trim()) params.set("search", searchQuery.trim());
    const queryStr = params.toString() ? `?${params.toString()}` : "";

    const [listRes, statsRes] = await Promise.all([
      apiRequest<{ status: "ok"; enquiries: EnquiryRecord[] }>(
        `/admin/enquiries${queryStr}`
      ),
      apiRequest<{ status: "ok"; stats: EnquiryStats }>(
        "/admin/enquiries/stats"
      ),
    ]);

    return {
      enquiries: listRes.enquiries,
      stats: statsRes.stats,
    };
  }, [statusFilter, searchQuery]);

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchEnquiriesData();
      setEnquiries(data.enquiries);
      setStats(data.stats);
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
        setStats(data.stats);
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
    setSearchQuery(searchInput);
  };

  const openManageDialog = (enquiry: EnquiryRecord) => {
    setSelected(enquiry);
    setEditStatus(enquiry.status);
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
          adminNotes: editNotes.trim() || null,
        }),
      });
      setSelected(null);
      setBanner({
        variant: "success",
        message: `Updated enquiry for ${selected.fullName}.`,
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

  const handleDelete = async (enquiry: EnquiryRecord) => {
    if (
      !window.confirm(`Delete enquiry from "${enquiry.fullName}" permanently?`)
    ) {
      return;
    }

    try {
      await apiRequest(`/admin/enquiries/${enquiry.id}`, { method: "DELETE" });
      if (selected?.id === enquiry.id) setSelected(null);
      setBanner({
        variant: "success",
        message: `Deleted enquiry from ${enquiry.fullName}.`,
      });
      await loadEnquiries();
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to delete enquiry",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy">
          Enquiries Inbox
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track customer trip requests, update follow-up status, and reply via
          WhatsApp.
        </p>
      </div>

      {banner && <StatusBanner variant={banner.variant} message={banner.message} />}

      {/* Filter & Search Bar */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={statusFilter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setStatusFilter("all")}
          >
            All ({stats?.total ?? 0})
          </Button>
          {ENQUIRY_STATUS_OPTIONS.map((opt) => (
            <Button
              key={opt.value}
              type="button"
              variant={statusFilter === opt.value ? "default" : "outline"}
              size="sm"
              onClick={() => setStatusFilter(opt.value)}
            >
              {opt.label} ({stats ? stats[opt.value] : 0})
            </Button>
          ))}
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="flex w-full max-w-sm items-center gap-2"
        >
          <Input
            placeholder="Search name, mobile, destination..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <Button type="submit" variant="outline" size="icon" aria-label="Search">
            <Search className="h-4 w-4" />
          </Button>
        </form>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Enquiries ({enquiries.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-teal" />
              <span>Loading enquiries...</span>
            </div>
          ) : enquiries.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No enquiries match the selected filter.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Traveller</TableHead>
                  <TableHead>Destination</TableHead>
                  <TableHead>Travel Date</TableHead>
                  <TableHead>Guests</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {enquiries.map((enquiry) => (
                  <TableRow key={enquiry.id}>
                    <TableCell>
                      <p className="font-semibold text-navy">
                        {enquiry.fullName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        +91 {enquiry.mobileNumber}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p>{enquiry.destination}</p>
                      {enquiry.packageName && (
                        <p className="text-xs text-muted-foreground">
                          Package: {enquiry.packageName}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>{enquiry.travelDate}</TableCell>
                    <TableCell>{enquiry.travellers}</TableCell>
                    <TableCell>
                      <Badge
                        variant={ENQUIRY_STATUS_BADGE_VARIANT[enquiry.status]}
                      >
                        {enquiry.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openManageDialog(enquiry)}
                        >
                          Manage
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(enquiry)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent>
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>Enquiry from {selected.fullName}</DialogTitle>
                <DialogDescription>
                  Submitted on{" "}
                  {new Date(selected.createdAt).toLocaleString("en-IN")}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-3 rounded-lg border border-border bg-canvas p-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Mobile</p>
                  <p className="font-medium">+91 {selected.mobileNumber}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Destination</p>
                  <p className="font-medium">{selected.destination}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Travel Date</p>
                  <p className="font-medium">{selected.travelDate}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Travellers</p>
                  <p className="font-medium">{selected.travellers}</p>
                </div>
                {selected.packageName && (
                  <div className="sm:col-span-2">
                    <p className="text-xs text-muted-foreground">
                      Linked Package
                    </p>
                    <p className="font-medium">{selected.packageName}</p>
                  </div>
                )}
                {selected.message && (
                  <div className="sm:col-span-2">
                    <p className="text-xs text-muted-foreground">Message</p>
                    <p className="mt-0.5 whitespace-pre-line text-foreground">
                      {selected.message}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <a
                  href={buildWhatsAppUrl(
                    `Hello ${selected.fullName}, thank you for your enquiry with ExploreWorld Travels regarding ${selected.destination} (${selected.travelDate} for ${selected.travellers} travellers).`,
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
              </div>

              <form onSubmit={handleSaveEnquiry} className="space-y-4">
                {modalError && (
                  <StatusBanner variant="error" message={modalError} />
                )}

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
                    {ENQUIRY_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="enq-notes">Internal Admin Notes</Label>
                  <Textarea
                    id="enq-notes"
                    rows={3}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Record follow-up details, quoted price, or customer preferences..."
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
    </div>
  );
}
