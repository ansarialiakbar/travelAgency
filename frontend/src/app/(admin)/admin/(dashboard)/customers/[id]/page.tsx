"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  CalendarCheck2,
  ExternalLink,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquareText,
  Phone,
  Save,
} from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api";
import { isOwnerRole } from "@/lib/admin-helpers";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type {
  CustomerBookingHistoryItem,
  CustomerDetailResponse,
  CustomerEnquiryHistoryItem,
  CustomerRecord,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

function AdminCustomerDetailContent() {
  const params = useParams<{ id: string }>();
  const customerId = params?.id;
  const adminUser = useAdminUser();
  const isOwner = isOwnerRole(adminUser?.role);

  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [enquiries, setEnquiries] = useState<CustomerEnquiryHistoryItem[]>([]);
  const [bookings, setBookings] = useState<CustomerBookingHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{
    variant: "error" | "success";
    message: string;
  } | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchCustomer = useCallback(async () => {
    if (!customerId) return null;
    return apiRequest<CustomerDetailResponse>(`/admin/customers/${customerId}`);
  }, [customerId]);

  useEffect(() => {
    if (!adminUser || !customerId) return;
    let active = true;
    fetchCustomer()
      .then((res) => {
        if (!active || !res) return;
        setCustomer(res.customer);
        setEnquiries(res.enquiries);
        setBookings(res.bookings);
        setFullName(res.customer.fullName);
        setPhone(res.customer.phone);
        setEmail(res.customer.email ?? "");
        setInternalNotes(res.customer.internalNotes ?? "");
      })
      .catch((err) => {
        if (!active) return;
        setBanner({
          variant: "error",
          message:
            err instanceof ApiError
              ? err.message
              : "Failed to load customer profile",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [adminUser, customerId, fetchCustomer]);

  const handleSaveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!customer) return;

    setSaving(true);
    setBanner(null);
    try {
      const res = await apiRequest<{ status: "ok"; customer: CustomerRecord }>(
        `/admin/customers/${customer.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            fullName: fullName.trim(),
            phone: phone.trim(),
            email: email.trim() || null,
            internalNotes: internalNotes.trim() || null,
          }),
        }
      );
      setCustomer(res.customer);
      setFullName(res.customer.fullName);
      setPhone(res.customer.phone);
      setEmail(res.customer.email ?? "");
      setInternalNotes(res.customer.internalNotes ?? "");
      setBanner({
        variant: "success",
        message: "Customer profile and internal CRM notes saved.",
      });
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to update customer",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-teal" />
        <span>Loading customer CRM profile...</span>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/customers">
            <ArrowLeft className="h-4 w-4" />
            Back to Customers
          </Link>
        </Button>
        {banner && <StatusBanner variant={banner.variant} message={banner.message} />}
      </div>
    );
  }

  const whatsappHref = buildWhatsAppUrl(
    `Hello ${customer.fullName}, greeting from ExploreWorld Travels!`,
    `91${customer.phone}`
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
            <Link href="/admin/customers">
              <ArrowLeft className="h-4 w-4" />
              Back to Customers CRM
            </Link>
          </Button>
          <h1 className="text-2xl font-bold tracking-tight text-navy">
            {customer.fullName}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Phone className="h-3.5 w-3.5 text-teal" />
              +91 {customer.phone}
            </span>
            <span className="inline-flex items-center gap-1">
              <Mail className="h-3.5 w-3.5 text-teal" />
              {customer.email ?? "No email on file"}
            </span>
            <span>
              Customer since{" "}
              {new Date(customer.createdAt).toLocaleDateString("en-IN")}
            </span>
          </div>
        </div>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 self-start rounded-lg bg-teal px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-dark sm:self-auto"
        >
          <MessageCircle className="h-4 w-4" />
          Message on WhatsApp
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {banner && <StatusBanner variant={banner.variant} message={banner.message} />}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Editable Customer Details & Internal Notes */}
        <div className="lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Profile &amp; Internal CRM Notes</CardTitle>
              <CardDescription>
                Contact details and private staff notes (never exposed publicly).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="cust-name">Full Name *</Label>
                  <Input
                    id="cust-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={!isOwner}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cust-phone">Mobile Number *</Label>
                  <Input
                    id="cust-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={!isOwner}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cust-email">Email Address</Label>
                  <Input
                    id="cust-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={!isOwner}
                    placeholder="Optional traveller email"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cust-notes">Internal Notes</Label>
                  <Textarea
                    id="cust-notes"
                    rows={4}
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    disabled={!isOwner}
                    placeholder="Preferred hotels, dietary notes, family travel habits..."
                  />
                </div>

                {isOwner && (
                  <Button type="submit" className="w-full" disabled={saving}>
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving Profile...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        Save Customer Profile
                      </>
                    )}
                  </Button>
                )}
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right: Enquiry History & Booking History (kept strictly distinct) */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquareText className="h-4 w-4 text-teal" />
                Enquiry History ({enquiries.length})
              </CardTitle>
              <CardDescription>
                All trip enquiries submitted under this traveller&apos;s profile.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {enquiries.length === 0 ? (
                <p className="py-4 text-xs text-muted-foreground">
                  No enquiries recorded for this customer.
                </p>
              ) : (
                <div className="space-y-3">
                  {enquiries.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-canvas p-3.5 text-sm sm:flex-row sm:items-center"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-navy">
                            {item.enquiryReference}
                          </span>
                          <StatusBadge status={item.status} />
                        </div>
                        <p className="font-medium text-navy">
                          {item.destination}
                          {item.packageName ? ` — ${item.packageName}` : ""}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Travel Date: {item.travelDate} &bull; {item.travellers}{" "}
                          travellers
                          {item.assignedAdminName
                            ? ` • Assigned: ${item.assignedAdminName}`
                            : ""}
                        </p>
                      </div>

                      <Button asChild variant="outline" size="sm">
                        <Link href={`/admin/enquiries/${item.id}`}>
                          View Enquiry
                        </Link>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarCheck2 className="h-4 w-4 text-teal" />
                Booking History ({bookings.length})
              </CardTitle>
              <CardDescription>
                Confirmed or pending bookings linked to this customer (tracked separately from enquiries).
              </CardDescription>
            </CardHeader>
            <CardContent>
              {bookings.length === 0 ? (
                <p className="py-4 text-xs text-muted-foreground">
                  No bookings recorded for this customer yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {bookings.map((booking) => (
                    <div
                      key={booking.id}
                      className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-canvas p-3.5 text-sm sm:flex-row sm:items-center"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-navy">
                            {booking.bookingReference}
                          </span>
                          <StatusBadge status={booking.status} />
                        </div>
                        <p className="font-medium text-navy">
                          {booking.packageName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {booking.travelStartDate} to {booking.travelEndDate} &bull;{" "}
                          {booking.travellers} travellers
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1.5 text-right">
                        <p className="font-semibold text-navy">
                          {booking.currency}{" "}
                          {booking.agreedTotalAmount.toLocaleString("en-IN")}
                        </p>
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/admin/bookings/${booking.id}`}>
                            Manage Booking
                          </Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function AdminCustomerDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-teal" />
          <span>Loading customer CRM profile...</span>
        </div>
      }
    >
      <AdminCustomerDetailContent />
    </Suspense>
  );
}
