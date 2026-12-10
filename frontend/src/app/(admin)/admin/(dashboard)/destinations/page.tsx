"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { z } from "zod";
import { ApiError, apiRequest } from "@/lib/api";
import type { DestinationRecord } from "@/types/api";
import { useAdminUser } from "@/components/admin/admin-shell";
import { ImageUploader } from "@/components/admin/image-uploader";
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

const destinationFormSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  slug: z.string().trim().optional(),
  country: z.string().trim().min(2, "Country is required"),
  tagline: z.string().trim().min(2, "Tagline is required"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters"),
  imageUrl: z.string().trim().min(1, "Image URL or upload is required"),
  imagePublicId: z.string().nullable().optional(),
  imageAlt: z.string().trim().min(2, "Image alt text is required"),
  startingPrice: z.coerce.number().int().min(0, "Price must be 0 or more"),
  startingPriceLabel: z.string().trim().optional(),
  isFeatured: z.boolean(),
  isActive: z.boolean(),
  displayOrder: z.coerce.number().int().min(0),
});

interface DestinationFormState {
  name: string;
  slug: string;
  country: string;
  tagline: string;
  description: string;
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  startingPrice: string;
  startingPriceLabel: string;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: string;
}

const EMPTY_FORM: DestinationFormState = {
  name: "",
  slug: "",
  country: "",
  tagline: "",
  description: "",
  imageUrl: "",
  imagePublicId: null,
  imageAlt: "",
  startingPrice: "0",
  startingPriceLabel: "",
  isFeatured: true,
  isActive: true,
  displayOrder: "0",
};

export default function AdminDestinationsPage() {
  const adminUser = useAdminUser();
  const [destinations, setDestinations] = useState<DestinationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{
    variant: "error" | "success";
    message: string;
  } | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<DestinationFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchDestinations = useCallback(async () => {
    const res = await apiRequest<{
      status: "ok";
      destinations: DestinationRecord[];
    }>("/admin/destinations");
    return res.destinations;
  }, []);

  const loadDestinations = useCallback(async () => {
    try {
      const items = await fetchDestinations();
      setDestinations(items);
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError
            ? err.message
            : "Failed to fetch destinations",
      });
    } finally {
      setLoading(false);
    }
  }, [fetchDestinations]);

  useEffect(() => {
    if (!adminUser) return;
    let active = true;
    fetchDestinations()
      .then((items) => {
        if (active) setDestinations(items);
      })
      .catch((err) => {
        if (active) {
          setBanner({
            variant: "error",
            message:
              err instanceof ApiError
                ? err.message
                : "Failed to fetch destinations",
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [adminUser, fetchDestinations]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setDialogOpen(true);
  };

  const openEditModal = (dest: DestinationRecord) => {
    setEditingId(dest.id);
    setForm({
      name: dest.name,
      slug: dest.slug,
      country: dest.country,
      tagline: dest.tagline,
      description: dest.description,
      imageUrl: dest.imageUrl,
      imagePublicId: dest.imagePublicId,
      imageAlt: dest.imageAlt,
      startingPrice: String(dest.startingPrice),
      startingPriceLabel: dest.startingPriceLabel,
      isFeatured: dest.isFeatured,
      isActive: dest.isActive,
      displayOrder: String(dest.displayOrder),
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const parsed = destinationFormSchema.safeParse({
      ...form,
      slug: form.slug.trim() || undefined,
      startingPriceLabel: form.startingPriceLabel.trim() || undefined,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Please check all fields");
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/admin/destinations/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(parsed.data),
        });
        setBanner({
          variant: "success",
          message: `Updated "${parsed.data.name}" successfully.`,
        });
      } else {
        await apiRequest("/admin/destinations", {
          method: "POST",
          body: JSON.stringify(parsed.data),
        });
        setBanner({
          variant: "success",
          message: `Created "${parsed.data.name}" successfully.`,
        });
      }

      setDialogOpen(false);
      await loadDestinations();
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Failed to save destination"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (dest: DestinationRecord) => {
    if (
      !window.confirm(
        `Delete destination "${dest.name}"? Linked packages will remain but lose their destination link.`
      )
    ) {
      return;
    }

    setDeletingId(dest.id);
    setBanner(null);
    try {
      await apiRequest(`/admin/destinations/${dest.id}`, {
        method: "DELETE",
      });
      setBanner({
        variant: "success",
        message: `Deleted "${dest.name}".`,
      });
      await loadDestinations();
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to delete destination",
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">
            Destinations
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage travel destinations shown on the public website.
          </p>
        </div>
        <Button type="button" onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Add Destination
        </Button>
      </div>

      {banner && <StatusBanner variant={banner.variant} message={banner.message} />}

      <Card>
        <CardHeader>
          <CardTitle>All Destinations ({destinations.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-teal" />
              <span>Loading destinations...</span>
            </div>
          ) : destinations.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No destinations found. Click &ldquo;Add Destination&rdquo; to create one.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Destination</TableHead>
                  <TableHead>Country</TableHead>
                  <TableHead>Starting Price</TableHead>
                  <TableHead>Visibility</TableHead>
                  <TableHead>Order</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {destinations.map((dest) => (
                  <TableRow key={dest.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={dest.imageUrl}
                          alt={dest.imageAlt}
                          className="h-11 w-14 shrink-0 rounded-md object-cover border border-border"
                        />
                        <div>
                          <p className="font-semibold text-navy">{dest.name}</p>
                          <p className="text-xs text-muted-foreground">
                            /{dest.slug}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{dest.country}</TableCell>
                    <TableCell>{dest.startingPriceLabel}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant={dest.isActive ? "success" : "secondary"}>
                          {dest.isActive ? "Active" : "Hidden"}
                        </Badge>
                        {dest.isFeatured && (
                          <Badge variant="outline">Featured</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{dest.displayOrder}</TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEditModal(dest)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={deletingId === dest.id}
                          onClick={() => handleDelete(dest)}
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
              {editingId ? "Edit Destination" : "Add Destination"}
            </DialogTitle>
            <DialogDescription>
              Configure destination details, pricing display, and cover photo.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            {formError && <StatusBanner variant="error" message={formError} />}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="dest-name">Destination Name *</Label>
                <Input
                  id="dest-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Kashmir"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dest-country">Country *</Label>
                <Input
                  id="dest-country"
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  placeholder="e.g. India"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dest-slug">Slug (optional)</Label>
                <Input
                  id="dest-slug"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="Auto-generated if blank"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dest-order">Display Order</Label>
                <Input
                  id="dest-order"
                  type="number"
                  min={0}
                  value={form.displayOrder}
                  onChange={(e) =>
                    setForm({ ...form, displayOrder: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dest-price">Starting Price (INR) *</Label>
                <Input
                  id="dest-price"
                  type="number"
                  min={0}
                  value={form.startingPrice}
                  onChange={(e) =>
                    setForm({ ...form, startingPrice: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dest-price-label">Price Label (optional)</Label>
                <Input
                  id="dest-price-label"
                  value={form.startingPriceLabel}
                  onChange={(e) =>
                    setForm({ ...form, startingPriceLabel: e.target.value })
                  }
                  placeholder="e.g. From ₹18,999"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dest-tagline">Tagline *</Label>
              <Input
                id="dest-tagline"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                placeholder="e.g. Valleys, Shikaras & Alpine Meadows"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dest-desc">Description *</Label>
              <Textarea
                id="dest-desc"
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                required
              />
            </div>

            <ImageUploader
              folder="destinations"
              label="Destination Image *"
              imageUrl={form.imageUrl}
              imagePublicId={form.imagePublicId}
              onImageChange={(url, publicId) =>
                setForm((prev) => ({
                  ...prev,
                  imageUrl: url,
                  imagePublicId: publicId,
                }))
              }
            />

            <div className="space-y-1.5">
              <Label htmlFor="dest-alt">Image Alt Text *</Label>
              <Input
                id="dest-alt"
                value={form.imageAlt}
                onChange={(e) => setForm({ ...form, imageAlt: e.target.value })}
                placeholder="Descriptive alt text for accessibility"
                required
              />
            </div>

            <div className="flex flex-wrap gap-6 rounded-lg border border-border bg-canvas px-4 py-3">
              <label className="flex items-center gap-2.5 text-sm font-medium">
                <Switch
                  checked={form.isActive}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, isActive: checked })
                  }
                />
                <span>Active (Visible on Website)</span>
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
                  "Create Destination"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
