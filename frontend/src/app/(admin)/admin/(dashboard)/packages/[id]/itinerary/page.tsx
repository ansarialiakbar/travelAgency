"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ExternalLink,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Route,
  Trash2,
} from "lucide-react";
import { z } from "zod";
import { ApiError, apiRequest } from "@/lib/api";
import type { PackageItineraryDayRecord } from "@/types/api";
import { useAdminUser } from "@/components/admin/admin-shell";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { ImageUploader } from "@/components/admin/image-uploader";
import { StatusBanner } from "@/components/admin/status-banner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";

interface ItineraryPackageSummary {
  id: string;
  slug: string;
  title: string;
  duration: string;
  isPublished: boolean;
}

const dayFormSchema = z.object({
  dayNumber: z.coerce
    .number()
    .int("Day number must be a whole number")
    .min(1, "Day number must be at least 1")
    .max(60, "Day number cannot exceed 60"),
  title: z.string().trim().min(2, "Day title is required (at least 2 characters)").max(200),
  description: z
    .string()
    .trim()
    .min(2, "Day description is required")
    .max(4000),
  imageUrl: z.string().trim().nullable().optional(),
});

interface DayFormState {
  dayNumber: string;
  title: string;
  description: string;
  imageUrl: string;
}

function AdminPackageItineraryContent() {
  const params = useParams<{ id: string }>();
  const packageId = params?.id;
  const adminUser = useAdminUser();

  const [pkg, setPkg] = useState<ItineraryPackageSummary | null>(null);
  const [days, setDays] = useState<PackageItineraryDayRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPreview, setShowPreview] = useState(true);
  const [banner, setBanner] = useState<{
    variant: "error" | "success";
    message: string;
  } | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDayId, setEditingDayId] = useState<string | null>(null);
  const [form, setForm] = useState<DayFormState>({
    dayNumber: "1",
    title: "",
    description: "",
    imageUrl: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [reordering, setReordering] = useState(false);

  const [deleteTarget, setDeleteTarget] =
    useState<PackageItineraryDayRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchItinerary = useCallback(async () => {
    if (!packageId) return null;
    return apiRequest<{
      status: "ok";
      package: ItineraryPackageSummary;
      days: PackageItineraryDayRecord[];
    }>(`/admin/packages/${packageId}/itinerary`);
  }, [packageId]);

  useEffect(() => {
    if (!adminUser || !packageId) return;
    let active = true;

    fetchItinerary()
      .then((res) => {
        if (!active || !res) return;
        setPkg(res.package);
        setDays(res.days);
      })
      .catch((err) => {
        if (!active) return;
        setBanner({
          variant: "error",
          message:
            err instanceof ApiError
              ? err.message
              : "Failed to load package itinerary",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [adminUser, packageId, fetchItinerary]);

  const openAddDay = () => {
    const nextNumber =
      days.length > 0 ? Math.max(...days.map((d) => d.dayNumber)) + 1 : 1;
    setEditingDayId(null);
    setForm({
      dayNumber: String(nextNumber),
      title: "",
      description: "",
      imageUrl: "",
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const openEditDay = (day: PackageItineraryDayRecord) => {
    setEditingDayId(day.id);
    setForm({
      dayNumber: String(day.dayNumber),
      title: day.title,
      description: day.description,
      imageUrl: day.imageUrl ?? "",
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSaveDay = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!packageId) return;
    setFormError(null);

    const parsed = dayFormSchema.safeParse({
      ...form,
      imageUrl: form.imageUrl.trim() || null,
    });
    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Please complete all required fields."
      );
      return;
    }

    setSaving(true);
    try {
      if (editingDayId) {
        const res = await apiRequest<{
          status: "ok";
          days: PackageItineraryDayRecord[];
        }>(`/admin/packages/${packageId}/itinerary/${editingDayId}`, {
          method: "PATCH",
          body: JSON.stringify(parsed.data),
        });
        setDays(res.days);
        setBanner({
          variant: "success",
          message: `Updated Day ${parsed.data.dayNumber}: ${parsed.data.title}.`,
        });
      } else {
        const res = await apiRequest<{
          status: "ok";
          days: PackageItineraryDayRecord[];
        }>(`/admin/packages/${packageId}/itinerary`, {
          method: "POST",
          body: JSON.stringify(parsed.data),
        });
        setDays(res.days);
        setBanner({
          variant: "success",
          message: `Added Day ${parsed.data.dayNumber}: ${parsed.data.title}.`,
        });
      }
      setDialogOpen(false);
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Failed to save itinerary day"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, direction: "up" | "down") => {
    if (!packageId) return;
    const swapIdx = direction === "up" ? index - 1 : index + 1;
    if (swapIdx < 0 || swapIdx >= days.length) return;

    const reordered = [...days];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(swapIdx, 0, moved);

    setReordering(true);
    setBanner(null);
    try {
      const res = await apiRequest<{
        status: "ok";
        days: PackageItineraryDayRecord[];
      }>(`/admin/packages/${packageId}/itinerary/reorder`, {
        method: "PUT",
        body: JSON.stringify({
          orderedDayIds: reordered.map((d) => d.id),
        }),
      });
      setDays(res.days);
      setBanner({
        variant: "success",
        message: "Itinerary order updated cleanly (Days 1–" + res.days.length + ").",
      });
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to reorder days",
      });
    } finally {
      setReordering(false);
    }
  };

  const confirmDelete = async () => {
    if (!packageId || !deleteTarget) return;
    setDeleting(true);
    setBanner(null);
    try {
      const res = await apiRequest<{
        status: "ok";
        days: PackageItineraryDayRecord[];
      }>(`/admin/packages/${packageId}/itinerary/${deleteTarget.id}`, {
        method: "DELETE",
      });
      setDays(res.days);
      setBanner({
        variant: "success",
        message: `Removed "${deleteTarget.title}" and renumbered remaining days.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError
            ? err.message
            : "Failed to delete itinerary day",
      });
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-teal" />
        <span>Loading itinerary builder...</span>
      </div>
    );
  }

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
            <Link href="/admin/packages">
              <ArrowLeft className="h-4 w-4" />
              Back to Tour Packages
            </Link>
          </Button>
          <h1 className="text-2xl font-bold tracking-tight text-navy">
            {pkg ? `Itinerary Builder — ${pkg.title}` : "Itinerary Builder"}
          </h1>
          {pkg && (
            <p className="text-sm text-muted-foreground">
              {pkg.duration} &bull; {days.length}{" "}
              {days.length === 1 ? "day" : "days"} configured
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowPreview((prev) => !prev)}
          >
            <Eye className="h-4 w-4" />
            {showPreview ? "Hide Public Preview" : "Show Public Preview"}
          </Button>
          {pkg?.isPublished && (
            <Button asChild variant="outline" size="sm">
              <Link
                href={`/packages/${pkg.slug}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Live Page
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </Button>
          )}
          <Button type="button" size="sm" onClick={openAddDay}>
            <Plus className="h-4 w-4" />
            Add Day
          </Button>
        </div>
      </div>

      {banner && <StatusBanner variant={banner.variant} message={banner.message} />}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Editor Column */}
        <div className={showPreview ? "lg:col-span-7" : "lg:col-span-12"}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Route className="h-4 w-4 text-teal" />
                Day-by-Day Plan ({days.length})
              </CardTitle>
              <CardDescription>
                Add, edit, upload day photos, and move days up or down. Day numbers remain sequential and unique per package.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {days.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border py-10 text-center">
                  <p className="text-sm font-medium text-navy">
                    No itinerary days configured yet
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Click &ldquo;Add Day&rdquo; to start building the schedule.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    className="mt-4"
                    onClick={openAddDay}
                  >
                    <Plus className="h-4 w-4" />
                    Add Day 1
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {days.map((day, idx) => (
                    <div
                      key={day.id}
                      className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-canvas p-4 sm:flex-row sm:items-start"
                    >
                      <div className="flex flex-1 gap-3.5">
                        {day.imageUrl && (
                          <div className="h-16 w-24 shrink-0 overflow-hidden rounded-md border border-border bg-white">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={day.imageUrl}
                              alt={day.title}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <span className="inline-block rounded bg-teal-soft/70 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-teal-dark">
                            Day {day.dayNumber}
                          </span>
                          <h3 className="text-base font-bold text-navy">
                            {day.title}
                          </h3>
                          <p className="text-sm leading-relaxed text-ink-muted">
                            {day.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1 self-end sm:self-start">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          disabled={idx === 0 || reordering}
                          onClick={() => handleMove(idx, "up")}
                          aria-label={`Move Day ${day.dayNumber} up`}
                          title="Move Up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          disabled={idx === days.length - 1 || reordering}
                          onClick={() => handleMove(idx, "down")}
                          aria-label={`Move Day ${day.dayNumber} down`}
                          title="Move Down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEditDay(day)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => setDeleteTarget(day)}
                          aria-label={`Delete Day ${day.dayNumber}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Live Public Preview */}
        {showPreview && (
          <div className="lg:col-span-5">
            <Card className="sticky top-20">
              <CardHeader>
                <CardTitle>Public Itinerary Preview</CardTitle>
                <CardDescription>
                  Matches how the day-by-day timeline renders on the public package page.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {days.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted-foreground">
                    Add days to preview the public itinerary layout.
                  </p>
                ) : (
                  <ol className="space-y-4">
                    {days.map((day) => (
                      <li
                        key={day.id}
                        className="rounded-xl border border-border-subtle bg-canvas p-4"
                      >
                        <p className="text-xs font-semibold uppercase tracking-wider text-teal-dark">
                          Day {day.dayNumber}
                        </p>
                        <h4 className="mt-1 text-base font-bold text-navy">
                          {day.title}
                        </h4>
                        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                          {day.description}
                        </p>
                        {day.imageUrl && (
                          <div className="mt-3 overflow-hidden rounded-lg border border-border-subtle bg-surface">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={day.imageUrl}
                              alt={`Day ${day.dayNumber}: ${day.title}`}
                              className="h-36 w-full object-cover"
                            />
                          </div>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Add / Edit Day Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editingDayId ? "Edit Itinerary Day" : "Add Itinerary Day"}
            </DialogTitle>
            <DialogDescription>
              Set the day number, heading, daily plan, and an optional Cloudinary photo.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveDay} className="space-y-4">
            {formError && <StatusBanner variant="error" message={formError} />}

            <div className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-1.5 sm:col-span-1">
                <Label htmlFor="itin-day-num">Day # *</Label>
                <Input
                  id="itin-day-num"
                  type="number"
                  min={1}
                  max={60}
                  value={form.dayNumber}
                  onChange={(e) =>
                    setForm({ ...form, dayNumber: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-3">
                <Label htmlFor="itin-title">Day Title *</Label>
                <Input
                  id="itin-title"
                  placeholder="e.g. Arrival in Srinagar & Shikara Ride"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="itin-desc">Day Description *</Label>
              <Textarea
                id="itin-desc"
                rows={4}
                placeholder="Describe transfers, sightseeing stops, and overnight stay..."
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                required
              />
            </div>

            <ImageUploader
              folder="itineraries"
              label="Optional Day Photo"
              imageUrl={form.imageUrl}
              placeholder="Optional photo URL or upload to Cloudinary"
              onImageChange={(url) =>
                setForm((prev) => ({ ...prev, imageUrl: url }))
              }
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : editingDayId ? (
                  "Save Changes"
                ) : (
                  "Add Day"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Itinerary Day"
        description={
          deleteTarget
            ? `Remove Day ${deleteTarget.dayNumber} ("${deleteTarget.title}")? Remaining days will be renumbered sequentially.`
            : ""
        }
        confirmLabel="Delete Day"
        destructive
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default function AdminPackageItineraryPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-teal" />
          <span>Loading itinerary builder...</span>
        </div>
      }
    >
      <AdminPackageItineraryContent />
    </Suspense>
  );
}
