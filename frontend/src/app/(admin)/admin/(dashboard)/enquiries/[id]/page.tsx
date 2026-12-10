"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Calendar,
  CalendarCheck,
  ExternalLink,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  Save,
  User,
  Users,
} from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api";
import { ENQUIRY_STATUS_OPTIONS, isOwnerRole } from "@/lib/admin-helpers";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type {
  AssignableAdminRecord,
  EnquiryDetailRecord,
  EnquiryStatus,
} from "@/types/api";
import { useAdminUser } from "@/components/admin/admin-shell";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

function AdminEnquiryDetailContent() {
  const params = useParams<{ id: string }>();
  const enquiryId = params?.id;
  const adminUser = useAdminUser();

  const [enquiry, setEnquiry] = useState<EnquiryDetailRecord | null>(null);
  const [assignees, setAssignees] = useState<AssignableAdminRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{
    variant: "error" | "success";
    message: string;
  } | null>(null);

  const [status, setStatus] = useState<EnquiryStatus>("new");
  const [assignedAdminId, setAssignedAdminId] = useState<string>("");
  const [adminNotes, setAdminNotes] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);

  const [noteDraft, setNoteDraft] = useState("");
  const [addingNote, setAddingNote] = useState(false);

  const owner = isOwnerRole(adminUser?.role);
  const statusOptions = owner
    ? ENQUIRY_STATUS_OPTIONS
    : ENQUIRY_STATUS_OPTIONS.filter((o) => o.value !== "converted");

  const fetchDetailData = useCallback(async () => {
    if (!enquiryId) return null;
    const isOwner = isOwnerRole(adminUser?.role);
    const [detailRes, assigneesRes] = await Promise.all([
      apiRequest<{ status: "ok"; enquiry: EnquiryDetailRecord }>(
        `/admin/enquiries/${enquiryId}`
      ),
      isOwner
        ? apiRequest<{ status: "ok"; admins: AssignableAdminRecord[] }>(
            "/admin/enquiries/assignees"
          )
        : Promise.resolve({ status: "ok" as const, admins: [] }),
    ]);
    return {
      enquiry: detailRes.enquiry,
      admins: assigneesRes.admins,
    };
  }, [enquiryId, adminUser?.role]);

  const applyDetailData = useCallback(
    (data: { enquiry: EnquiryDetailRecord; admins: AssignableAdminRecord[] }) => {
      setEnquiry(data.enquiry);
      setAssignees(data.admins);
      setStatus(data.enquiry.status);
      setAssignedAdminId(data.enquiry.assignedAdminId ?? "");
      setAdminNotes(data.enquiry.adminNotes ?? "");
    },
    []
  );

  const loadDetail = useCallback(async () => {
    const data = await fetchDetailData();
    if (data) applyDetailData(data);
  }, [fetchDetailData, applyDetailData]);

  useEffect(() => {
    if (!adminUser || !enquiryId) return;
    let active = true;
    fetchDetailData()
      .then((data) => {
        if (!active || !data) return;
        applyDetailData(data);
      })
      .catch((err) => {
        if (!active) return;
        setBanner({
          variant: "error",
          message:
            err instanceof ApiError
              ? err.message
              : "Failed to load enquiry details",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [adminUser, enquiryId, fetchDetailData, applyDetailData]);

  const handleUpdateEnquiry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!enquiry) return;

    setSavingMeta(true);
    setBanner(null);
    try {
      const res = await apiRequest<{
        status: "ok";
        enquiry: EnquiryDetailRecord;
      }>(`/admin/enquiries/${enquiry.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          ...(owner ? { assignedAdminId: assignedAdminId || null } : {}),
          adminNotes: adminNotes.trim() || null,
        }),
      });
      setEnquiry(res.enquiry);
      setBanner({
        variant: "success",
        message: "Enquiry status and assignment saved.",
      });
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to update enquiry",
      });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleAddNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!enquiry) return;

    const trimmed = noteDraft.trim();
    if (!trimmed) {
      setBanner({
        variant: "error",
        message: "Please write a follow-up note before submitting.",
      });
      return;
    }

    setAddingNote(true);
    setBanner(null);
    try {
      await apiRequest(`/admin/enquiries/${enquiry.id}/notes`, {
        method: "POST",
        body: JSON.stringify({ note: trimmed }),
      });
      setNoteDraft("");
      await loadDetail();
      setBanner({
        variant: "success",
        message: "Follow-up note added to timeline.",
      });
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to add follow-up note",
      });
    } finally {
      setAddingNote(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-teal" />
        <span>Loading enquiry details...</span>
      </div>
    );
  }

  if (!enquiry) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/enquiries">
            <ArrowLeft className="h-4 w-4" />
            Back to Enquiries
          </Link>
        </Button>
        {banner && <StatusBanner variant={banner.variant} message={banner.message} />}
      </div>
    );
  }

  const whatsappHref = buildWhatsAppUrl(
    `Hello ${enquiry.fullName}, thank you for your enquiry (${enquiry.enquiryReference}) with ExploreWorld Travels regarding ${enquiry.destination} (${enquiry.travelDate} for ${enquiry.travellers} travellers).`,
    `91${enquiry.mobileNumber}`
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
            <Link href="/admin/enquiries">
              <ArrowLeft className="h-4 w-4" />
              Back to Enquiries CRM
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-navy">
              {enquiry.fullName}
            </h1>
            <span className="rounded-md border border-border bg-canvas px-2.5 py-0.5 font-mono text-xs font-semibold text-navy">
              {enquiry.enquiryReference}
            </span>
            <StatusBadge status={enquiry.status} />
          </div>
          <p className="text-xs text-muted-foreground">
            Received on {new Date(enquiry.createdAt).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {enquiry.customerId && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/admin/customers/${enquiry.customerId}`}>
                <User className="h-4 w-4" />
                Customer Profile
              </Link>
            </Button>
          )}
          {owner && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/admin/bookings?enquiryId=${enquiry.id}`}>
                <CalendarCheck className="h-4 w-4" />
                Convert to Booking
              </Link>
            </Button>
          )}
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-teal px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-dark"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp Traveller
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {banner && <StatusBanner variant={banner.variant} message={banner.message} />}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Trip & Customer Information + Follow-up Notes */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Enquiry &amp; Contact Details</CardTitle>
              <CardDescription>
                Submitted trip preferences and traveller contact information.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 text-teal" />
                <div>
                  <p className="text-xs text-muted-foreground">Mobile Number</p>
                  <p className="font-semibold text-navy">
                    +91 {enquiry.mobileNumber}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 text-teal" />
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="font-medium text-navy">
                    {enquiry.email ?? "Not provided"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-4 w-4 text-teal" />
                <div>
                  <p className="text-xs text-muted-foreground">
                    Preferred Travel Date
                  </p>
                  <p className="font-medium text-navy">{enquiry.travelDate}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Users className="mt-0.5 h-4 w-4 text-teal" />
                <div>
                  <p className="text-xs text-muted-foreground">Travellers</p>
                  <p className="font-medium text-navy">{enquiry.travellers}</p>
                </div>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Destination</p>
                <p className="font-semibold text-navy">{enquiry.destination}</p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Linked Package</p>
                <p className="font-medium text-navy">
                  {enquiry.packageName ?? "General destination enquiry"}
                </p>
              </div>

              {enquiry.message && (
                <div className="rounded-lg border border-border bg-canvas p-3 sm:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Traveller Message
                  </p>
                  <p className="mt-1 whitespace-pre-line text-foreground">
                    {enquiry.message}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Follow-up Notes Timeline */}
          <Card>
            <CardHeader>
              <CardTitle>Follow-up Notes ({enquiry.notes.length})</CardTitle>
              <CardDescription>
                Internal timestamped call logs and advisor follow-ups (never shown publicly).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <form onSubmit={handleAddNote} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="followup-note">Add Follow-up Note</Label>
                  <Textarea
                    id="followup-note"
                    rows={3}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="e.g. Spoke with traveller on call, shared Kashmir 5N quote of Rs 48,000..."
                  />
                </div>
                <Button type="submit" size="sm" disabled={addingNote}>
                  {addingNote ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Adding Note...
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      Add Note
                    </>
                  )}
                </Button>
              </form>

              {enquiry.notes.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
                  No follow-up notes recorded yet.
                </p>
              ) : (
                <ol className="space-y-3 border-t border-border pt-4">
                  {enquiry.notes.map((note) => (
                    <li
                      key={note.id}
                      className="rounded-lg border border-border bg-canvas p-3.5 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="font-semibold text-navy">
                          {note.adminName}
                        </span>
                        <span>
                          {new Date(note.createdAt).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <p className="mt-1.5 whitespace-pre-line text-foreground">
                        {note.note}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Workflow Status & Admin Assignment */}
        <div className="lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Enquiry Workflow</CardTitle>
              <CardDescription>
                Update pipeline stage or assign a team advisor.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateEnquiry} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="detail-status">Pipeline Status</Label>
                  <select
                    id="detail-status"
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as EnquiryStatus)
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

                {owner && (
                  <div className="space-y-1.5">
                    <Label htmlFor="detail-assignee">Assigned Admin</Label>
                    <select
                      id="detail-assignee"
                      value={assignedAdminId}
                      onChange={(e) => setAssignedAdminId(e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <option value="">Unassigned</option>
                      {assignees.map((admin) => (
                        <option key={admin.id} value={admin.id}>
                          {admin.name} ({admin.email})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="detail-summary-notes">
                    Quick Summary Note
                  </Label>
                  <Textarea
                    id="detail-summary-notes"
                    rows={4}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Pinned summary note for this enquiry..."
                  />
                </div>

                <Button type="submit" className="w-full" disabled={savingMeta}>
                  {savingMeta ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving Changes...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Enquiry Settings
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function AdminEnquiryDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-teal" />
          <span>Loading enquiry details...</span>
        </div>
      }
    >
      <AdminEnquiryDetailContent />
    </Suspense>
  );
}
