"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Calendar,
  Download,
  ExternalLink,
  IndianRupee,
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
import {
  BOOKING_STATUS_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  PAYMENT_STATUS_OPTIONS,
} from "@/lib/admin-helpers";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type {
  BookingDetailRecord,
  BookingStatus,
  PaymentMethod,
  PaymentStatus,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

function AdminBookingDetailContent() {
  const params = useParams<{ id: string }>();
  const bookingId = params?.id;
  const adminUser = useAdminUser();

  const [booking, setBooking] = useState<BookingDetailRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{
    variant: "error" | "success";
    message: string;
  } | null>(null);

  // Editable booking fields
  const [status, setStatus] = useState<BookingStatus>("pending");
  const [travelStartDate, setTravelStartDate] = useState("");
  const [travelEndDate, setTravelEndDate] = useState("");
  const [travellers, setTravellers] = useState("1");
  const [agreedTotalAmount, setAgreedTotalAmount] = useState("0");
  const [notes, setNotes] = useState("");
  const [savingBooking, setSavingBooking] = useState(false);

  // Add payment form
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("paid");
  const [transactionReference, setTransactionReference] = useState("");
  const [paidDate, setPaidDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [addingPayment, setAddingPayment] = useState(false);

  const syncFormState = useCallback((b: BookingDetailRecord) => {
    setBooking(b);
    setStatus(b.status);
    setTravelStartDate(b.travelStartDate);
    setTravelEndDate(b.travelEndDate);
    setTravellers(String(b.travellers));
    setAgreedTotalAmount(String(b.agreedTotalAmount));
    setNotes(b.notes ?? "");
  }, []);

  const fetchBooking = useCallback(async () => {
    if (!bookingId) return null;
    const res = await apiRequest<{
      status: "ok";
      booking: BookingDetailRecord;
    }>(`/admin/bookings/${bookingId}`);
    return res.booking;
  }, [bookingId]);

  useEffect(() => {
    if (!adminUser || !bookingId) return;
    let active = true;

    fetchBooking()
      .then((b) => {
        if (!active || !b) return;
        syncFormState(b);
      })
      .catch((err) => {
        if (!active) return;
        setBanner({
          variant: "error",
          message:
            err instanceof ApiError
              ? err.message
              : "Failed to load booking details",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [adminUser, bookingId, fetchBooking, syncFormState]);

  const handleSaveBooking = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!booking) return;

    if (travelEndDate < travelStartDate) {
      setBanner({
        variant: "error",
        message: "Travel end date cannot be before travel start date.",
      });
      return;
    }

    setSavingBooking(true);
    setBanner(null);
    try {
      const res = await apiRequest<{
        status: "ok";
        booking: BookingDetailRecord;
      }>(`/admin/bookings/${booking.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          travelStartDate,
          travelEndDate,
          travellers: Number(travellers),
          agreedTotalAmount: Number(agreedTotalAmount),
          notes: notes.trim() || null,
        }),
      });
      syncFormState(res.booking);
      setBanner({
        variant: "success",
        message: "Booking details and status updated.",
      });
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to update booking",
      });
    } finally {
      setSavingBooking(false);
    }
  };

  const handleQuickStatus = async (nextStatus: BookingStatus) => {
    if (!booking) return;
    setSavingBooking(true);
    setBanner(null);
    try {
      const res = await apiRequest<{
        status: "ok";
        booking: BookingDetailRecord;
      }>(`/admin/bookings/${booking.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      syncFormState(res.booking);
      setBanner({
        variant: "success",
        message: `Booking marked as ${nextStatus}.`,
      });
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError
            ? err.message
            : "Failed to update booking status",
      });
    } finally {
      setSavingBooking(false);
    }
  };

  const handleAddPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!booking) return;

    const numericAmount = Number(paymentAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setBanner({
        variant: "error",
        message: "Payment amount must be greater than 0.",
      });
      return;
    }

    if (paymentStatus === "paid" && numericAmount > booking.remainingAmount) {
      setBanner({
        variant: "error",
        message: `Payment exceeds remaining balance of ${booking.currency} ${booking.remainingAmount.toLocaleString(
          "en-IN"
        )}.`,
      });
      return;
    }

    setAddingPayment(true);
    setBanner(null);
    try {
      const res = await apiRequest<{
        status: "ok";
        booking: BookingDetailRecord;
      }>(`/admin/bookings/${booking.id}/payments`, {
        method: "POST",
        body: JSON.stringify({
          amount: numericAmount,
          paymentMethod,
          paymentStatus,
          transactionReference: transactionReference.trim() || null,
          paidAt: paidDate ? `${paidDate}T12:00:00.000Z` : null,
        }),
      });
      syncFormState(res.booking);
      setPaymentAmount("");
      setTransactionReference("");
      setBanner({
        variant: "success",
        message: `Recorded ${paymentStatus} payment of ${booking.currency} ${numericAmount.toLocaleString(
          "en-IN"
        )}.`,
      });
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to record payment",
      });
    } finally {
      setAddingPayment(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-teal" />
        <span>Loading booking details...</span>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/bookings">
            <ArrowLeft className="h-4 w-4" />
            Back to Bookings
          </Link>
        </Button>
        {banner && <StatusBanner variant={banner.variant} message={banner.message} />}
      </div>
    );
  }

  const paidRatio =
    booking.agreedTotalAmount > 0
      ? Math.min(
          100,
          Math.round((booking.amountPaid / booking.agreedTotalAmount) * 100)
        )
      : 100;

  const whatsappHref = buildWhatsAppUrl(
    `Hello ${booking.customerName}, regarding your booking (${booking.bookingReference}) for ${booking.packageName} (${booking.travelStartDate} to ${booking.travelEndDate}).`,
    `91${booking.customerPhone}`
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="-ml-2 text-muted-foreground"
          >
            <Link href="/admin/bookings">
              <ArrowLeft className="h-4 w-4" />
              Back to Bookings
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-bold tracking-tight text-navy">
              {booking.bookingReference}
            </h1>
            <StatusBadge status={booking.status} />
          </div>
          <p className="text-sm font-medium text-ink">
            {booking.packageName} &bull; {booking.customerName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/v1/admin/bookings/${booking.id}/pdf`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-white px-3 text-xs font-semibold text-navy shadow-xs transition-colors hover:border-teal hover:text-teal-dark"
          >
            <Download className="h-3.5 w-3.5" />
            Download Confirmation PDF
          </a>
          <Button asChild variant="outline" size="sm">
            <Link href={`/admin/customers/${booking.customerId}`}>
              <User className="h-4 w-4" />
              Customer Profile
            </Link>
          </Button>
          {booking.enquiryId && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/admin/enquiries/${booking.enquiryId}`}>
                Originating Enquiry ({booking.enquiryReference})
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
            WhatsApp Customer
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {banner && <StatusBanner variant={banner.variant} message={banner.message} />}

      {/* Balance Display Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Agreed Total</CardDescription>
            <CardTitle className="text-2xl text-navy">
              {booking.currency}{" "}
              {booking.agreedTotalAmount.toLocaleString("en-IN")}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Confirmed package value for {booking.travellers} travellers
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Amount Paid</CardDescription>
            <CardTitle className="text-2xl text-emerald-700">
              {booking.currency} {booking.amountPaid.toLocaleString("en-IN")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-2 w-full overflow-hidden rounded-full bg-border">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all"
                style={{ width: `${paidRatio}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {paidRatio}% collected ({booking.paymentCount} payment entries)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Remaining Balance</CardDescription>
            <CardTitle className="text-2xl text-navy">
              {booking.currency}{" "}
              {booking.remainingAmount.toLocaleString("en-IN")}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {booking.remainingAmount === 0
              ? "Fully settled"
              : "Outstanding balance due from customer"}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Customer Summary + Booking Edit Form */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Traveller &amp; Trip Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-teal" />
                <span className="font-semibold text-navy">
                  {booking.customerName}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-teal" />
                <span>+91 {booking.customerPhone}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-teal" />
                <span>{booking.customerEmail ?? "No email recorded"}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-teal" />
                <span>
                  {booking.travelStartDate} to {booking.travelEndDate}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-teal" />
                <span>{booking.travellers} travellers</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Update Booking &amp; Status</CardTitle>
              <CardDescription>
                Quick status actions or edit dates, guests, and agreed amount.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {booking.status === "pending" && (
                <Button
                  type="button"
                  size="sm"
                  className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
                  disabled={savingBooking}
                  onClick={() => handleQuickStatus("confirmed")}
                >
                  Confirm Booking
                </Button>
              )}

              <form onSubmit={handleSaveBooking} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-bk-status">Booking Status</Label>
                  <select
                    id="edit-bk-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as BookingStatus)}
                    className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {BOOKING_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-bk-start">Start Date</Label>
                    <Input
                      id="edit-bk-start"
                      type="date"
                      value={travelStartDate}
                      onChange={(e) => setTravelStartDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-bk-end">End Date</Label>
                    <Input
                      id="edit-bk-end"
                      type="date"
                      value={travelEndDate}
                      onChange={(e) => setTravelEndDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-bk-guests">Travellers</Label>
                    <Input
                      id="edit-bk-guests"
                      type="number"
                      min={1}
                      max={500}
                      value={travellers}
                      onChange={(e) => setTravellers(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-bk-total">
                      Agreed Total ({booking.currency})
                    </Label>
                    <Input
                      id="edit-bk-total"
                      type="number"
                      min={0}
                      step="0.01"
                      value={agreedTotalAmount}
                      onChange={(e) => setAgreedTotalAmount(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-bk-notes">Booking Notes</Label>
                  <Textarea
                    id="edit-bk-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={savingBooking}
                >
                  {savingBooking ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Booking Updates
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right: Record Manual Payment + Payment History */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IndianRupee className="h-4 w-4 text-teal" />
                Record Manual Payment
              </CardTitle>
              <CardDescription>
                Record manual UPI, bank transfer, cash, or card instalments. Paid amounts cannot exceed the remaining balance ({booking.currency}{" "}
                {booking.remainingAmount.toLocaleString("en-IN")}).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddPayment} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="pay-amount">
                      Amount ({booking.currency}) *
                    </Label>
                    <Input
                      id="pay-amount"
                      type="number"
                      min="1"
                      step="0.01"
                      placeholder={`Max ${booking.remainingAmount}`}
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pay-method">Payment Method *</Label>
                    <select
                      id="pay-method"
                      value={paymentMethod}
                      onChange={(e) =>
                        setPaymentMethod(e.target.value as PaymentMethod)
                      }
                      className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {PAYMENT_METHOD_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pay-status">Payment Status *</Label>
                    <select
                      id="pay-status"
                      value={paymentStatus}
                      onChange={(e) =>
                        setPaymentStatus(e.target.value as PaymentStatus)
                      }
                      className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {PAYMENT_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pay-date">Paid Date</Label>
                    <Input
                      id="pay-date"
                      type="date"
                      value={paidDate}
                      onChange={(e) => setPaidDate(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pay-ref">
                    Transaction Reference (Optional)
                  </Label>
                  <Input
                    id="pay-ref"
                    placeholder="e.g. UTR / UPI Ref / Receipt #"
                    value={transactionReference}
                    onChange={(e) => setTransactionReference(e.target.value)}
                  />
                </div>

                <Button type="submit" disabled={addingPayment}>
                  {addingPayment ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Recording Payment...
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      Add Payment Entry
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                Payment History ({booking.payments.length})
              </CardTitle>
              <CardDescription>
                Immutable ledger of all manual payments and refunds linked to this booking.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {booking.payments.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
                  No payments recorded yet for this booking.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Paid Date</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Reference</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {booking.payments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="whitespace-nowrap text-xs">
                          {payment.paidAt
                            ? new Date(payment.paidAt).toLocaleDateString(
                                "en-IN"
                              )
                            : new Date(payment.createdAt).toLocaleDateString(
                                "en-IN"
                              )}
                        </TableCell>
                        <TableCell className="text-xs uppercase">
                          {payment.paymentMethod.replace("_", " ")}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {payment.transactionReference ?? "—"}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={payment.paymentStatus} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right font-semibold text-navy">
                          {payment.paymentStatus === "refunded" ? "-" : ""}
                          {payment.currency}{" "}
                          {payment.amount.toLocaleString("en-IN")}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function AdminBookingDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-teal" />
          <span>Loading booking details...</span>
        </div>
      }
    >
      <AdminBookingDetailContent />
    </Suspense>
  );
}
