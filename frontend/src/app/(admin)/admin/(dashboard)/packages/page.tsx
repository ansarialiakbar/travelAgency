"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { z } from "zod";
import { ApiError, apiRequest } from "@/lib/api";
import { arrayToLines, linesToArray } from "@/lib/admin-helpers";
import type {
  DestinationRecord,
  ItineraryItem,
  TourPackageRecord,
} from "@/types/api";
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

const packageFormSchema = z.object({
  destinationId: z.string().nullable().optional(),
  name: z.string().trim().min(2, "Package name is required"),
  slug: z.string().trim().optional(),
  destinationName: z.string().trim().min(2, "Destination name is required"),
  duration: z.string().trim().min(2, "Duration is required"),
  startingPrice: z.coerce.number().int().min(0, "Price must be 0 or more"),
  priceDisplay: z.string().trim().optional(),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters"),
  highlights: z.array(z.string()),
  itinerary: z.array(
    z.object({
      day: z.coerce.number().int().min(1),
      title: z.string().trim().min(2, "Itinerary day title is required"),
      description: z
        .string()
        .trim()
        .min(2, "Itinerary day description is required"),
    })
  ),
  inclusions: z.array(z.string()),
  exclusions: z.array(z.string()),
  imageUrl: z.string().trim().min(1, "Image URL or upload is required"),
  imagePublicId: z.string().nullable().optional(),
  imageAlt: z.string().trim().min(2, "Image alt text is required"),
  isFeatured: z.boolean(),
  isActive: z.boolean(),
  displayOrder: z.coerce.number().int().min(0),
});

interface PackageFormState {
  destinationId: string;
  name: string;
  slug: string;
  destinationName: string;
  duration: string;
  startingPrice: string;
  priceDisplay: string;
  description: string;
  highlightsText: string;
  inclusionsText: string;
  exclusionsText: string;
  itinerary: ItineraryItem[];
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: string;
}

const EMPTY_FORM: PackageFormState = {
  destinationId: "",
  name: "",
  slug: "",
  destinationName: "",
  duration: "",
  startingPrice: "0",
  priceDisplay: "",
  description: "",
  highlightsText: "",
  inclusionsText: "",
  exclusionsText: "",
  itinerary: [],
  imageUrl: "",
  imagePublicId: null,
  imageAlt: "",
  isFeatured: true,
  isActive: true,
  displayOrder: "0",
};

export default function AdminPackagesPage() {
  const adminUser = useAdminUser();
  const [packages, setPackages] = useState<TourPackageRecord[]>([]);
  const [destinations, setDestinations] = useState<DestinationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{
    variant: "error" | "success";
    message: string;
  } | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PackageFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    const [pkgRes, destRes] = await Promise.all([
      apiRequest<{ status: "ok"; packages: TourPackageRecord[] }>(
        "/admin/packages"
      ),
      apiRequest<{ status: "ok"; destinations: DestinationRecord[] }>(
        "/admin/destinations"
      ),
    ]);
    return {
      packages: pkgRes.packages,
      destinations: destRes.destinations,
    };
  }, []);

  const loadData = useCallback(async () => {
    try {
      const data = await fetchData();
      setPackages(data.packages);
      setDestinations(data.destinations);
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to load tour packages",
      });
    } finally {
      setLoading(false);
    }
  }, [fetchData]);

  useEffect(() => {
    if (!adminUser) return;
    let active = true;
    fetchData()
      .then((data) => {
        if (!active) return;
        setPackages(data.packages);
        setDestinations(data.destinations);
      })
      .catch((err) => {
        if (!active) return;
        setBanner({
          variant: "error",
          message:
            err instanceof ApiError
              ? err.message
              : "Failed to load tour packages",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [adminUser, fetchData]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setDialogOpen(true);
  };

  const openEditModal = (pkg: TourPackageRecord) => {
    setEditingId(pkg.id);
    setForm({
      destinationId: pkg.destinationId ?? "",
      name: pkg.name,
      slug: pkg.slug,
      destinationName: pkg.destinationName,
      duration: pkg.duration,
      startingPrice: String(pkg.startingPrice),
      priceDisplay: pkg.priceDisplay,
      description: pkg.description,
      highlightsText: arrayToLines(pkg.highlights),
      inclusionsText: arrayToLines(pkg.inclusions),
      exclusionsText: arrayToLines(pkg.exclusions),
      itinerary: pkg.itinerary,
      imageUrl: pkg.imageUrl,
      imagePublicId: pkg.imagePublicId,
      imageAlt: pkg.imageAlt,
      isFeatured: pkg.isFeatured,
      isActive: pkg.isActive,
      displayOrder: String(pkg.displayOrder),
    });
    setFormError(null);
    setDialogOpen(true);
  };

  const handleDestinationSelect = (destinationId: string) => {
    const matched = destinations.find((d) => d.id === destinationId);
    setForm((prev) => ({
      ...prev,
      destinationId,
      destinationName: matched ? matched.name : prev.destinationName,
    }));
  };

  const addItineraryDay = () => {
    setForm((prev) => ({
      ...prev,
      itinerary: [
        ...prev.itinerary,
        {
          day: prev.itinerary.length + 1,
          title: "",
          description: "",
        },
      ],
    }));
  };

  const updateItineraryDay = (
    index: number,
    field: keyof ItineraryItem,
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      itinerary: prev.itinerary.map((item, idx) =>
        idx === index
          ? {
              ...item,
              [field]: field === "day" ? Number(value) || 1 : value,
            }
          : item
      ),
    }));
  };

  const removeItineraryDay = (index: number) => {
    setForm((prev) => ({
      ...prev,
      itinerary: prev.itinerary.filter((_, idx) => idx !== index),
    }));
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const parsed = packageFormSchema.safeParse({
      destinationId: form.destinationId || null,
      name: form.name,
      slug: form.slug.trim() || undefined,
      destinationName: form.destinationName,
      duration: form.duration,
      startingPrice: form.startingPrice,
      priceDisplay: form.priceDisplay.trim() || undefined,
      description: form.description,
      highlights: linesToArray(form.highlightsText),
      itinerary: form.itinerary,
      inclusions: linesToArray(form.inclusionsText),
      exclusions: linesToArray(form.exclusionsText),
      imageUrl: form.imageUrl,
      imagePublicId: form.imagePublicId,
      imageAlt: form.imageAlt,
      isFeatured: form.isFeatured,
      isActive: form.isActive,
      displayOrder: form.displayOrder,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Please check all fields");
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/admin/packages/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(parsed.data),
        });
        setBanner({
          variant: "success",
          message: `Updated package "${parsed.data.name}".`,
        });
      } else {
        await apiRequest("/admin/packages", {
          method: "POST",
          body: JSON.stringify(parsed.data),
        });
        setBanner({
          variant: "success",
          message: `Created package "${parsed.data.name}".`,
        });
      }

      setDialogOpen(false);
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Failed to save package"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pkg: TourPackageRecord) => {
    if (!window.confirm(`Delete tour package "${pkg.name}"?`)) {
      return;
    }

    setDeletingId(pkg.id);
    setBanner(null);
    try {
      await apiRequest(`/admin/packages/${pkg.id}`, { method: "DELETE" });
      setBanner({
        variant: "success",
        message: `Deleted package "${pkg.name}".`,
      });
      await loadData();
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to delete package",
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
            Tour Packages
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create and manage holiday itineraries, highlights, and pricing.
          </p>
        </div>
        <Button type="button" onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Add Package
        </Button>
      </div>

      {banner && <StatusBanner variant={banner.variant} message={banner.message} />}

      <Card>
        <CardHeader>
          <CardTitle>All Tour Packages ({packages.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-teal" />
              <span>Loading tour packages...</span>
            </div>
          ) : packages.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No tour packages found.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Package</TableHead>
                  <TableHead>Destination</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Visibility</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {packages.map((pkg) => (
                  <TableRow key={pkg.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={pkg.imageUrl}
                          alt={pkg.imageAlt}
                          className="h-11 w-14 shrink-0 rounded-md object-cover border border-border"
                        />
                        <div>
                          <p className="font-semibold text-navy">{pkg.name}</p>
                          <p className="text-xs text-muted-foreground">
                            /{pkg.slug}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{pkg.destinationName}</TableCell>
                    <TableCell>{pkg.duration}</TableCell>
                    <TableCell>{pkg.priceDisplay}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant={pkg.isActive ? "success" : "secondary"}>
                          {pkg.isActive ? "Active" : "Hidden"}
                        </Badge>
                        {pkg.isFeatured && (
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
                          onClick={() => openEditModal(pkg)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={deletingId === pkg.id}
                          onClick={() => handleDelete(pkg)}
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
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Tour Package" : "Add Tour Package"}
            </DialogTitle>
            <DialogDescription>
              Configure package pricing, highlights, and day-by-day itinerary.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            {formError && <StatusBanner variant="error" message={formError} />}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="pkg-name">Package Name *</Label>
                <Input
                  id="pkg-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Kashmir Escape"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pkg-dest-select">Linked Destination</Label>
                <select
                  id="pkg-dest-select"
                  value={form.destinationId}
                  onChange={(e) => handleDestinationSelect(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <option value="">None / Custom Destination</option>
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.country})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pkg-dest-name">Destination Label *</Label>
                <Input
                  id="pkg-dest-name"
                  value={form.destinationName}
                  onChange={(e) =>
                    setForm({ ...form, destinationName: e.target.value })
                  }
                  placeholder="e.g. Kashmir"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pkg-duration">Duration *</Label>
                <Input
                  id="pkg-duration"
                  value={form.duration}
                  onChange={(e) =>
                    setForm({ ...form, duration: e.target.value })
                  }
                  placeholder="e.g. 5 Days / 4 Nights"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pkg-price">Starting Price (INR) *</Label>
                <Input
                  id="pkg-price"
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
                <Label htmlFor="pkg-price-display">
                  Price Display (optional)
                </Label>
                <Input
                  id="pkg-price-display"
                  value={form.priceDisplay}
                  onChange={(e) =>
                    setForm({ ...form, priceDisplay: e.target.value })
                  }
                  placeholder="Auto-formatted e.g. ₹18,999"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pkg-slug">Slug (optional)</Label>
                <Input
                  id="pkg-slug"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="Auto-generated if blank"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pkg-order">Display Order</Label>
                <Input
                  id="pkg-order"
                  type="number"
                  min={0}
                  value={form.displayOrder}
                  onChange={(e) =>
                    setForm({ ...form, displayOrder: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pkg-desc">Description *</Label>
              <Textarea
                id="pkg-desc"
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="pkg-highlights">
                  Highlights (1 per line)
                </Label>
                <Textarea
                  id="pkg-highlights"
                  rows={4}
                  value={form.highlightsText}
                  onChange={(e) =>
                    setForm({ ...form, highlightsText: e.target.value })
                  }
                  placeholder={"1 Night Dal Lake Houseboat\nGulmarg Day Trip"}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pkg-inclusions">
                  Inclusions (1 per line)
                </Label>
                <Textarea
                  id="pkg-inclusions"
                  rows={4}
                  value={form.inclusionsText}
                  onChange={(e) =>
                    setForm({ ...form, inclusionsText: e.target.value })
                  }
                  placeholder={"Daily Breakfast\nAirport Transfers"}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pkg-exclusions">
                  Exclusions (1 per line)
                </Label>
                <Textarea
                  id="pkg-exclusions"
                  rows={4}
                  value={form.exclusionsText}
                  onChange={(e) =>
                    setForm({ ...form, exclusionsText: e.target.value })
                  }
                  placeholder={"Airfare\nPersonal Expenses"}
                />
              </div>
            </div>

            {/* Day-by-Day Itinerary */}
            <div className="space-y-2 rounded-lg border border-border bg-canvas p-4">
              <div className="flex items-center justify-between">
                <Label>Day-by-Day Itinerary (Optional)</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addItineraryDay}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Day
                </Button>
              </div>

              {form.itinerary.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No itinerary days added yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {form.itinerary.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-md border border-border bg-white p-3 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min={1}
                          className="w-20"
                          value={item.day}
                          onChange={(e) =>
                            updateItineraryDay(idx, "day", e.target.value)
                          }
                        />
                        <Input
                          placeholder="Day title (e.g. Arrival in Srinagar)"
                          value={item.title}
                          onChange={(e) =>
                            updateItineraryDay(idx, "title", e.target.value)
                          }
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeItineraryDay(idx)}
                          aria-label="Remove day"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      <Textarea
                        rows={2}
                        placeholder="Day activities and transfer details..."
                        value={item.description}
                        onChange={(e) =>
                          updateItineraryDay(idx, "description", e.target.value)
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <ImageUploader
              folder="packages"
              imageUrl={form.imageUrl}
              onImageChange={(url, publicId) =>
                setForm((prev) => ({
                  ...prev,
                  imageUrl: url,
                  imagePublicId: publicId,
                }))
              }
            />

            <div className="space-y-1.5">
              <Label htmlFor="pkg-alt">Image Alt Text *</Label>
              <Input
                id="pkg-alt"
                value={form.imageAlt}
                onChange={(e) => setForm({ ...form, imageAlt: e.target.value })}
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
                  "Create Package"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
