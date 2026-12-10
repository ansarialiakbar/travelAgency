"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Globe, Loader2, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { z } from "zod";
import { ApiError, apiRequest } from "@/lib/api";
import type { TestimonialRecord } from "@/types/api";
import { useAdminUser } from "@/components/admin/admin-shell";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { ImageUploader } from "@/components/admin/image-uploader";
import { StatusBadge } from "@/components/admin/status-badge";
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
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

const testimonialFormSchema = z.object({
  name: z.string().trim().min(2, "Traveller name is required"),
  location: z.string().trim().min(2, "Location is required"),
  trip: z.string().trim().min(2, "Trip name is required"),
  quote: z.string().trim().min(10, "Quote must be at least 10 characters"),
  rating: z.coerce.number().int().min(1).max(5),
  imageUrl: z.string().trim().nullable().optional(),
  isFeatured: z.boolean(),
  isPublished: z.boolean(),
  displayOrder: z.coerce.number().int().min(0),
});

interface TestimonialFormState {
  name: string;
  location: string;
  trip: string;
  quote: string;
  rating: string;
  imageUrl: string;
  isFeatured: boolean;
  isPublished: boolean;
  displayOrder: string;
}

const EMPTY_FORM: TestimonialFormState = {
  name: "",
  location: "",
  trip: "",
  quote: "",
  rating: "5",
  imageUrl: "",
  isFeatured: true,
  isPublished: true,
  displayOrder: "0",
};

export default function AdminTestimonialsPage() {
  const adminUser = useAdminUser();
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{
    variant: "error" | "success";
    message: string;
  } | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TestimonialFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TestimonialRecord | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  const fetchTestimonials = useCallback(async () => {
    const res = await apiRequest<{
      status: "ok";
      testimonials: TestimonialRecord[];
    }>("/admin/testimonials");
    return res.testimonials;
  }, []);

  const loadTestimonials = useCallback(async () => {
    try {
      const items = await fetchTestimonials();
      setTestimonials(items);
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError
            ? err.message
            : "Failed to load testimonials",
      });
    } finally {
      setLoading(false);
    }
  }, [fetchTestimonials]);

  useEffect(() => {
    if (!adminUser) return;
    let active = true;
    fetchTestimonials()
      .then((items) => {
        if (active) setTestimonials(items);
      })
      .catch((err) => {
        if (active) {
          setBanner({
            variant: "error",
            message:
              err instanceof ApiError
                ? err.message
                : "Failed to load testimonials",
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [adminUser, fetchTestimonials]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setDialogOpen(true);
  };

  const openEditModal = (item: TestimonialRecord) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      location: item.location,
      trip: item.trip,
      quote: item.quote,
      rating: String(item.rating),
      imageUrl: item.imageUrl ?? "",
      isFeatured: item.isFeatured,
      isPublished: item.isPublished ?? item.isActive,
      displayOrder: String(item.displayOrder),
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const parsed = testimonialFormSchema.safeParse({
      ...form,
      imageUrl: form.imageUrl.trim() || null,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Please check all fields");
      return;
    }

    const payload = {
      ...parsed.data,
      isActive: parsed.data.isPublished,
    };

    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/admin/testimonials/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setBanner({
          variant: "success",
          message: `Updated testimonial from "${parsed.data.name}".`,
        });
      } else {
        await apiRequest("/admin/testimonials", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setBanner({
          variant: "success",
          message: `Added testimonial from "${parsed.data.name}".`,
        });
      }

      setDialogOpen(false);
      await loadTestimonials();
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Failed to save testimonial"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (item: TestimonialRecord) => {
    const currentlyPublished = item.isPublished ?? item.isActive;
    const nextPublished = !currentlyPublished;
    setTogglingId(item.id);
    setBanner(null);

    try {
      await apiRequest(`/admin/testimonials/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          isPublished: nextPublished,
          isActive: nextPublished,
        }),
      });
      setBanner({
        variant: "success",
        message: `"${item.name}" is now ${
          nextPublished ? "published" : "unpublished (hidden from public site)"
        }.`,
      });
      await loadTestimonials();
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError
            ? err.message
            : "Failed to update visibility",
      });
    } finally {
      setTogglingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    setBanner(null);
    try {
      await apiRequest(`/admin/testimonials/${deleteTarget.id}`, {
        method: "DELETE",
      });
      setBanner({
        variant: "success",
        message: `Deleted testimonial from "${deleteTarget.name}".`,
      });
      setDeleteTarget(null);
      await loadTestimonials();
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError
            ? err.message
            : "Failed to delete testimonial",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">
            Testimonials
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Only publish genuine traveller reviews authorized for public display. Seeded sample entries are fictional demo data and should be replaced or unpublished before launch.
          </p>
        </div>
        <Button type="button" onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Add Testimonial
        </Button>
      </div>

      {banner && <StatusBanner variant={banner.variant} message={banner.message} />}

      <Card>
        <CardHeader>
          <CardTitle>All Testimonials ({testimonials.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-teal" />
              <span>Loading testimonials...</span>
            </div>
          ) : testimonials.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No testimonials found.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Traveller</TableHead>
                  <TableHead>Trip</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Visibility</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {testimonials.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <p className="font-semibold text-navy">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.location}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium">{item.trip}</p>
                      <p className="max-w-md truncate text-xs text-muted-foreground">
                        {item.quote}
                      </p>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1 font-medium text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        {item.rating}/5
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge
                          status={
                            (item.isPublished ?? item.isActive)
                              ? "published"
                              : "hidden"
                          }
                          label={
                            (item.isPublished ?? item.isActive)
                              ? "Published"
                              : "Unpublished"
                          }
                        />
                        {item.isFeatured && (
                          <Badge variant="outline">Featured</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={togglingId === item.id}
                          onClick={() => handleTogglePublished(item)}
                        >
                          {togglingId === item.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Globe className="h-3.5 w-3.5" />
                          )}
                          {(item.isPublished ?? item.isActive)
                            ? "Unpublish"
                            : "Publish"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEditModal(item)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => setDeleteTarget(item)}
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Testimonial" : "Add Testimonial"}
            </DialogTitle>
            <DialogDescription>
              Add or update traveller feedback displayed on the storefront.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            {formError && <StatusBanner variant="error" message={formError} />}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="rev-name">Traveller Name *</Label>
                <Input
                  id="rev-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rev-location">City / Location *</Label>
                <Input
                  id="rev-location"
                  value={form.location}
                  onChange={(e) =>
                    setForm({ ...form, location: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rev-trip">Trip Name *</Label>
                <Input
                  id="rev-trip"
                  value={form.trip}
                  onChange={(e) => setForm({ ...form, trip: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="rev-rating">Rating (1–5)</Label>
                  <select
                    id="rev-rating"
                    value={form.rating}
                    onChange={(e) =>
                      setForm({ ...form, rating: e.target.value })
                    }
                    className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} Stars
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="rev-order">Order</Label>
                  <Input
                    id="rev-order"
                    type="number"
                    min={0}
                    value={form.displayOrder}
                    onChange={(e) =>
                      setForm({ ...form, displayOrder: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rev-quote">Quote *</Label>
              <Textarea
                id="rev-quote"
                rows={4}
                value={form.quote}
                onChange={(e) => setForm({ ...form, quote: e.target.value })}
                required
              />
            </div>

            <ImageUploader
              folder="testimonials"
              label="Traveller Photo (Optional)"
              imageUrl={form.imageUrl}
              placeholder="Optional traveller photo URL or upload to Cloudinary"
              onImageChange={(url) =>
                setForm((prev) => ({ ...prev, imageUrl: url }))
              }
            />

            <div className="flex flex-wrap gap-6 rounded-lg border border-border bg-canvas px-4 py-3">
              <label className="flex items-center gap-2.5 text-sm font-medium">
                <Switch
                  checked={form.isPublished}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, isPublished: checked })
                  }
                />
                <span>Published (Authorized for Public Website)</span>
              </label>

              <label className="flex items-center gap-2.5 text-sm font-medium">
                <Switch
                  checked={form.isFeatured}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, isFeatured: checked })
                  }
                />
                <span>Featured on Homepage</span>
              </label>
            </div>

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
                ) : editingId ? (
                  "Save Changes"
                ) : (
                  "Create Testimonial"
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
        title="Delete Testimonial"
        description={
          deleteTarget
            ? `Permanently delete the testimonial from "${deleteTarget.name}"? You can also Unpublish it instead to archive from the public website.`
            : ""
        }
        confirmLabel="Delete Testimonial"
        destructive
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
