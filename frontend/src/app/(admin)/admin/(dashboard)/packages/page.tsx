"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Globe,
  Loader2,
  Pencil,
  Plus,
  Route,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { z } from "zod";
import { ApiError, apiRequest, uploadAdminImageWithProgress } from "@/lib/api";
import { arrayToLines, linesToArray } from "@/lib/admin-helpers";
import type {
  DestinationRecord,
  ItineraryItem,
  PaginationMeta,
  TourPackageRecord,
} from "@/types/api";
import { useAdminUser } from "@/components/admin/admin-shell";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/admin/data-table";
import { ImageUploader } from "@/components/admin/image-uploader";
import { PageHeader } from "@/components/admin/page-header";
import { SearchInput } from "@/components/admin/search-input";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const packageFormSchema = z
  .object({
    destinationId: z.string().nullable().optional(),
    title: z.string().trim().min(2, "Package title must be at least 2 characters"),
    slug: z
      .string()
      .trim()
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug must contain lowercase letters, numbers, and hyphens only"
      )
      .optional(),
    destinationName: z.string().trim().min(2, "Destination is required"),
    shortDescription: z
      .string()
      .trim()
      .min(10, "Short description must be at least 10 characters"),
    fullDescription: z
      .string()
      .trim()
      .min(10, "Full description must be at least 10 characters"),
    durationDays: z.coerce
      .number()
      .int("Duration days must be a whole number")
      .min(1, "Duration days must be at least 1")
      .max(60, "Duration days cannot exceed 60"),
    durationNights: z.coerce
      .number()
      .int("Duration nights must be a whole number")
      .min(0, "Duration nights cannot be negative")
      .max(60, "Duration nights cannot exceed 60"),
    duration: z.string().trim().optional(),
    pricePerPerson: z.coerce
      .number()
      .positive("Price per person must be greater than 0"),
    currency: z.string().trim().min(3).max(10),
    priceDisplay: z.string().trim().optional(),
    highlights: z.array(z.string()),
    inclusions: z.array(z.string()),
    exclusions: z.array(z.string()),
    gallery: z.array(z.string()),
    itinerary: z.array(
      z.object({
        day: z.coerce.number().int().min(1),
        title: z.string().trim().min(2, "Itinerary day title is required"),
        description: z
          .string()
          .trim()
          .min(2, "Itinerary day description is required"),
        imageUrl: z.string().trim().nullable().optional(),
      })
    ),
    imageUrl: z.string().trim().min(1, "Cover image URL or upload is required"),
    imagePublicId: z.string().nullable().optional(),
    imageAlt: z.string().trim().min(2, "Cover image alt text is required"),
    isFeatured: z.boolean(),
    isPublished: z.boolean(),
    displayOrder: z.coerce.number().int().min(0),
  })
  .refine((d) => d.durationNights <= d.durationDays + 1, {
    message: "Duration nights cannot exceed duration days + 1",
    path: ["durationNights"],
  });

interface PackageFormState {
  destinationId: string;
  title: string;
  slug: string;
  destinationName: string;
  shortDescription: string;
  fullDescription: string;
  durationDays: string;
  durationNights: string;
  duration: string;
  pricePerPerson: string;
  currency: string;
  priceDisplay: string;
  highlightsText: string;
  inclusionsText: string;
  exclusionsText: string;
  gallery: string[];
  itinerary: ItineraryItem[];
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  isFeatured: boolean;
  isPublished: boolean;
  displayOrder: string;
}

const EMPTY_FORM: PackageFormState = {
  destinationId: "",
  title: "",
  slug: "",
  destinationName: "",
  shortDescription: "",
  fullDescription: "",
  durationDays: "5",
  durationNights: "4",
  duration: "",
  pricePerPerson: "",
  currency: "INR",
  priceDisplay: "",
  highlightsText: "",
  inclusionsText: "",
  exclusionsText: "",
  gallery: [],
  itinerary: [],
  imageUrl: "",
  imagePublicId: null,
  imageAlt: "",
  isFeatured: true,
  isPublished: true,
  displayOrder: "0",
};

type SortOption =
  | "displayOrder:asc"
  | "createdAt:desc"
  | "createdAt:asc"
  | "price:asc"
  | "price:desc"
  | "title:asc";

const CURRENCY_OPTIONS = ["INR", "USD", "EUR", "AED", "SGD", "GBP"];

export default function AdminPackagesPage() {
  const adminUser = useAdminUser();
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [packages, setPackages] = useState<TourPackageRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [destinations, setDestinations] = useState<DestinationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{
    variant: "error" | "success";
    message: string;
  } | null>(null);

  // Filters, sorting, pagination
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [destinationFilter, setDestinationFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "unpublished"
  >("all");
  const [sortOption, setSortOption] = useState<SortOption>("displayOrder:asc");
  const [page, setPage] = useState(1);

  // Create / Edit dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [form, setForm] = useState<PackageFormState>(EMPTY_FORM);
  const [galleryUrlDraft, setGalleryUrlDraft] = useState("");
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [galleryProgress, setGalleryProgress] = useState(0);
  const [galleryError, setGalleryError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Status toggle & Confirm delete dialog
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TourPackageRecord | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  const fetchPackages = useCallback(async () => {
    const [sortBy, sortOrder] = sortOption.split(":") as [
      "displayOrder" | "createdAt" | "price" | "title",
      "asc" | "desc",
    ];
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", "10");
    params.set("status", statusFilter);
    params.set("sortBy", sortBy);
    params.set("sortOrder", sortOrder);
    if (destinationFilter) params.set("destinationId", destinationFilter);
    if (appliedSearch.trim()) params.set("search", appliedSearch.trim());

    const res = await apiRequest<{
      status: "ok";
      packages: TourPackageRecord[];
      meta: PaginationMeta;
    }>(`/admin/packages?${params.toString()}`);

    return res;
  }, [appliedSearch, destinationFilter, page, sortOption, statusFilter]);

  const reloadPackages = useCallback(async () => {
    try {
      const res = await fetchPackages();
      setPackages(res.packages);
      setMeta(res.meta);
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to load tour packages",
      });
    } finally {
      setLoading(false);
    }
  }, [fetchPackages]);

  useEffect(() => {
    if (!adminUser) return;
    let active = true;

    apiRequest<{ status: "ok"; destinations: DestinationRecord[] }>(
      "/admin/destinations"
    )
      .then((res) => {
        if (active) setDestinations(res.destinations);
      })
      .catch(() => {
        // Handled when loading packages
      });

    return () => {
      active = false;
    };
  }, [adminUser]);

  useEffect(() => {
    if (!adminUser) return;
    let active = true;

    fetchPackages()
      .then((res) => {
        if (!active) return;
        setPackages(res.packages);
        setMeta(res.meta);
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
  }, [adminUser, fetchPackages]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setGalleryUrlDraft("");
    setFormError(null);
    setDialogOpen(true);
  };

  const openEditModal = async (pkg: TourPackageRecord) => {
    setEditingId(pkg.id);
    setFormError(null);
    setGalleryUrlDraft("");
    setDialogOpen(true);
    setLoadingDetail(true);

    try {
      const res = await apiRequest<{ status: "ok"; package: TourPackageRecord }>(
        `/admin/packages/${pkg.id}`
      );
      const detail = res.package;
      setForm({
        destinationId: detail.destinationId ?? "",
        title: detail.title ?? detail.name,
        slug: detail.slug,
        destinationName: detail.destinationName,
        shortDescription: detail.shortDescription ?? detail.description,
        fullDescription: detail.fullDescription ?? detail.description,
        durationDays: String(detail.durationDays ?? 1),
        durationNights: String(detail.durationNights ?? 0),
        duration: detail.duration,
        pricePerPerson: String(detail.pricePerPerson ?? detail.startingPrice),
        currency: detail.currency ?? "INR",
        priceDisplay: detail.priceDisplay,
        highlightsText: arrayToLines(detail.highlights),
        inclusionsText: arrayToLines(detail.inclusions),
        exclusionsText: arrayToLines(detail.exclusions),
        gallery: detail.gallery ?? [],
        itinerary: detail.itinerary ?? [],
        imageUrl: detail.imageUrl,
        imagePublicId: detail.imagePublicId,
        imageAlt: detail.imageAlt,
        isFeatured: detail.isFeatured,
        isPublished: detail.isPublished ?? detail.isActive,
        displayOrder: String(detail.displayOrder),
      });
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : "Failed to load package details"
      );
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleDestinationSelect = (destinationId: string) => {
    const matched = destinations.find((d) => d.id === destinationId);
    setForm((prev) => ({
      ...prev,
      destinationId,
      destinationName: matched ? matched.name : prev.destinationName,
    }));
  };

  const handleAddGalleryUrl = () => {
    const trimmed = galleryUrlDraft.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      gallery: prev.gallery.includes(trimmed)
        ? prev.gallery
        : [...prev.gallery, trimmed],
    }));
    setGalleryUrlDraft("");
  };

  const handleGalleryUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setGalleryError(null);
    const allowed = new Set([
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ]);
    if (!allowed.has(file.type)) {
      setGalleryError(
        "Unsupported gallery image format. Use JPEG, PNG, WebP, or AVIF."
      );
      if (galleryInputRef.current) galleryInputRef.current.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setGalleryError(
        `Gallery image is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Max size is 5 MB.`
      );
      if (galleryInputRef.current) galleryInputRef.current.value = "";
      return;
    }

    setUploadingGallery(true);
    setGalleryProgress(0);
    setFormError(null);
    try {
      const uploaded = await uploadAdminImageWithProgress(
        file,
        "packages",
        (percent) => setGalleryProgress(percent)
      );
      setForm((prev) => ({
        ...prev,
        gallery: [...prev.gallery, uploaded.url],
      }));
    } catch (err) {
      setGalleryError(
        err instanceof ApiError ? err.message : "Gallery image upload failed"
      );
    } finally {
      setUploadingGallery(false);
      if (galleryInputRef.current) galleryInputRef.current.value = "";
    }
  };

  const removeGalleryItem = (index: number) => {
    setForm((prev) => ({
      ...prev,
      gallery: prev.gallery.filter((_, idx) => idx !== index),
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
              [field]:
                field === "day"
                  ? Number(value) || 1
                  : field === "imageUrl"
                    ? value.trim() || null
                    : value,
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
      title: form.title,
      slug: form.slug.trim() || undefined,
      destinationName: form.destinationName,
      shortDescription: form.shortDescription,
      fullDescription: form.fullDescription,
      durationDays: form.durationDays,
      durationNights: form.durationNights,
      duration: form.duration.trim() || undefined,
      pricePerPerson: form.pricePerPerson,
      currency: form.currency,
      priceDisplay: form.priceDisplay.trim() || undefined,
      highlights: linesToArray(form.highlightsText),
      inclusions: linesToArray(form.inclusionsText),
      exclusions: linesToArray(form.exclusionsText),
      gallery: form.gallery,
      itinerary: form.itinerary.map((item) => ({
        ...item,
        imageUrl: item.imageUrl?.trim() ? item.imageUrl.trim() : null,
      })),
      imageUrl: form.imageUrl,
      imagePublicId: form.imagePublicId,
      imageAlt: form.imageAlt,
      isFeatured: form.isFeatured,
      isPublished: form.isPublished,
      displayOrder: form.displayOrder,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Please check all fields");
      return;
    }

    const payload = {
      ...parsed.data,
      name: parsed.data.title,
      description: parsed.data.shortDescription,
      startingPrice: Math.round(parsed.data.pricePerPerson),
      isActive: parsed.data.isPublished,
    };

    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/admin/packages/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setBanner({
          variant: "success",
          message: `Updated package "${parsed.data.title}".`,
        });
      } else {
        await apiRequest("/admin/packages", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setBanner({
          variant: "success",
          message: `Created package "${parsed.data.title}".`,
        });
      }

      setDialogOpen(false);
      await reloadPackages();
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Failed to save package"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (pkg: TourPackageRecord) => {
    const currentPublished = pkg.isPublished ?? pkg.isActive;
    setTogglingId(pkg.id);
    setBanner(null);

    try {
      await apiRequest(`/admin/packages/${pkg.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isPublished: !currentPublished }),
      });
      setBanner({
        variant: "success",
        message: !currentPublished
          ? `Published "${pkg.title ?? pkg.name}" on the public website.`
          : `Unpublished "${pkg.title ?? pkg.name}".`,
      });
      await reloadPackages();
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to update status",
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    setBanner(null);
    try {
      const res = await apiRequest<{
        status: "ok";
        archived?: boolean;
        message: string;
      }>(`/admin/packages/${deleteTarget.id}`, {
        method: "DELETE",
      });
      setBanner({
        variant: "success",
        message: res.message,
      });
      setDeleteTarget(null);
      await reloadPackages();
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to delete package",
      });
    } finally {
      setDeleting(false);
    }
  };

  const columns: DataTableColumn<TourPackageRecord>[] = [
    {
      key: "package",
      header: "Package",
      render: (pkg) => (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={pkg.imageUrl}
            alt={pkg.imageAlt}
            className="h-11 w-14 shrink-0 rounded-md border border-border object-cover"
          />
          <div className="min-w-0">
            <p className="truncate font-semibold text-navy">
              {pkg.title ?? pkg.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">/{pkg.slug}</p>
          </div>
        </div>
      ),
    },
    {
      key: "destination",
      header: "Destination",
      render: (pkg) => pkg.destinationName,
    },
    {
      key: "duration",
      header: "Duration",
      render: (pkg) => (
        <div>
          <p>{pkg.duration}</p>
          <p className="text-xs text-muted-foreground">
            {pkg.durationDays ?? 1}D / {pkg.durationNights ?? 0}N
          </p>
        </div>
      ),
    },
    {
      key: "price",
      header: "Price",
      render: (pkg) => (
        <div>
          <p className="font-semibold text-navy">{pkg.priceDisplay}</p>
          <p className="text-[11px] text-muted-foreground">
            {pkg.currency ?? "INR"} / person
          </p>
        </div>
      ),
    },
    {
      key: "published",
      header: "Publication",
      render: (pkg) => {
        const isPub = pkg.isPublished ?? pkg.isActive;
        return <StatusBadge status={isPub ? "published" : "draft"} />;
      },
    },
    {
      key: "featured",
      header: "Featured",
      render: (pkg) => (
        <StatusBadge
          status={pkg.isFeatured ? "featured" : "hidden"}
          label={pkg.isFeatured ? "Featured" : "Standard"}
        />
      ),
    },
    {
      key: "createdAt",
      header: "Created",
      render: (pkg) =>
        new Date(pkg.createdAt).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (pkg) => {
        const isPub = pkg.isPublished ?? pkg.isActive;
        return (
          <div className="inline-flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={togglingId === pkg.id}
              onClick={() => handleTogglePublished(pkg)}
              title={isPub ? "Unpublish package" : "Publish package"}
            >
              {togglingId === pkg.id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Globe className="h-3.5 w-3.5" />
              )}
              <span className="hidden xl:inline">
                {isPub ? "Unpublish" : "Publish"}
              </span>
            </Button>
            <Button asChild variant="outline" size="sm" title="Manage day-by-day itinerary">
              <Link href={`/admin/packages/${pkg.id}/itinerary`}>
                <Route className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Itinerary</span>
              </Link>
            </Button>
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
              onClick={() => setDeleteTarget(pkg)}
              aria-label={`Delete ${pkg.title ?? pkg.name}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tour Packages"
        description="Create, edit, publish, and manage holiday packages, pricing, galleries, and itineraries."
        actions={
          <Button type="button" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Add Package
          </Button>
        }
      />

      {banner && <StatusBanner variant={banner.variant} message={banner.message} />}

      {/* Search, Filters & Sorting */}
      <Card>
        <CardContent className="pt-6">
          <form
            onSubmit={handleSearchSubmit}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end"
          >
            <div className="lg:col-span-4">
              <Label className="mb-1.5 block text-xs">Search Packages</Label>
              <SearchInput
                value={searchInput}
                onChange={(val) => {
                  setSearchInput(val);
                  if (!val) {
                    setPage(1);
                    setAppliedSearch("");
                  }
                }}
                placeholder="Search title, destination, slug..."
              />
            </div>

            <div className="lg:col-span-3">
              <Label htmlFor="filter-dest" className="mb-1.5 block text-xs">
                Destination
              </Label>
              <select
                id="filter-dest"
                value={destinationFilter}
                onChange={(e) => {
                  setPage(1);
                  setDestinationFilter(e.target.value);
                }}
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
              >
                <option value="">All Destinations</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.country})
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <Label htmlFor="filter-pub" className="mb-1.5 block text-xs">
                Publication
              </Label>
              <select
                id="filter-pub"
                value={statusFilter}
                onChange={(e) => {
                  setPage(1);
                  setStatusFilter(
                    e.target.value as "all" | "published" | "unpublished"
                  );
                }}
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
              >
                <option value="all">All Statuses</option>
                <option value="published">Published</option>
                <option value="unpublished">Unpublished</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <Label htmlFor="filter-sort" className="mb-1.5 block text-xs">
                Sort By
              </Label>
              <select
                id="filter-sort"
                value={sortOption}
                onChange={(e) => {
                  setPage(1);
                  setSortOption(e.target.value as SortOption);
                }}
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
              >
                <option value="displayOrder:asc">Display Order</option>
                <option value="createdAt:desc">Newest First</option>
                <option value="createdAt:asc">Oldest First</option>
                <option value="price:asc">Price: Low to High</option>
                <option value="price:desc">Price: High to Low</option>
                <option value="title:asc">Title (A–Z)</option>
              </select>
            </div>

            <div className="lg:col-span-1">
              <Button type="submit" variant="secondary" className="w-full">
                Go
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Packages Table & Pagination */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>
            Tour Packages ({meta.total})
          </CardTitle>
          <span className="text-xs text-muted-foreground">
            Page {meta.page} of {meta.totalPages}
          </span>
        </CardHeader>
        <CardContent className="space-y-4">
          <DataTable
            columns={columns}
            data={packages}
            rowKey={(pkg) => pkg.id}
            loading={loading}
            loadingLabel="Loading tour packages..."
            emptyTitle="No tour packages found"
            emptyDescription="No packages matched your search or filter criteria."
            emptyAction={
              <Button type="button" onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                Add First Package
              </Button>
            }
          />

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={meta.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <span className="text-xs font-medium text-muted-foreground">
                Page {meta.page} / {meta.totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={meta.page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Package Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Tour Package" : "Create Tour Package"}
            </DialogTitle>
            <DialogDescription>
              All fields are validated before saving to PostgreSQL. Published
              packages appear immediately on the public website.
            </DialogDescription>
          </DialogHeader>

          {loadingDetail ? (
            <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-teal" />
              <span>Loading package details...</span>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-5">
              {formError && <StatusBanner variant="error" message={formError} />}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="pkg-title">Package Title *</Label>
                  <Input
                    id="pkg-title"
                    value={form.title}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                    placeholder="e.g. Kashmir Escape"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pkg-slug">Slug (optional)</Label>
                  <Input
                    id="pkg-slug"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="Auto-generated from title if blank"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pkg-dest-select">Destination *</Label>
                  <select
                    id="pkg-dest-select"
                    value={form.destinationId}
                    onChange={(e) => handleDestinationSelect(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <option value="">Custom / Other Destination</option>
                    {destinations.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.country})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pkg-dest-name">Destination Display Label *</Label>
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

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="pkg-days">Duration Days *</Label>
                    <Input
                      id="pkg-days"
                      type="number"
                      min={1}
                      max={60}
                      value={form.durationDays}
                      onChange={(e) =>
                        setForm({ ...form, durationDays: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pkg-nights">Duration Nights *</Label>
                    <Input
                      id="pkg-nights"
                      type="number"
                      min={0}
                      max={60}
                      value={form.durationNights}
                      onChange={(e) =>
                        setForm({ ...form, durationNights: e.target.value })
                      }
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pkg-duration">
                    Duration Label Override (optional)
                  </Label>
                  <Input
                    id="pkg-duration"
                    value={form.duration}
                    onChange={(e) =>
                      setForm({ ...form, duration: e.target.value })
                    }
                    placeholder="e.g. 5 Days / 4 Nights"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2 space-y-1.5">
                    <Label htmlFor="pkg-price">Price Per Person *</Label>
                    <Input
                      id="pkg-price"
                      type="number"
                      min={1}
                      step="0.01"
                      value={form.pricePerPerson}
                      onChange={(e) =>
                        setForm({ ...form, pricePerPerson: e.target.value })
                      }
                      placeholder="18999"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pkg-currency">Currency *</Label>
                    <select
                      id="pkg-currency"
                      value={form.currency}
                      onChange={(e) =>
                        setForm({ ...form, currency: e.target.value })
                      }
                      className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {CURRENCY_OPTIONS.map((curr) => (
                        <option key={curr} value={curr}>
                          {curr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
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
                      placeholder="Auto-formatted"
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
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pkg-short-desc">Short Description *</Label>
                <Textarea
                  id="pkg-short-desc"
                  rows={2}
                  value={form.shortDescription}
                  onChange={(e) =>
                    setForm({ ...form, shortDescription: e.target.value })
                  }
                  placeholder="Concise summary shown on package cards..."
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pkg-full-desc">Full Description *</Label>
                <Textarea
                  id="pkg-full-desc"
                  rows={4}
                  value={form.fullDescription}
                  onChange={(e) =>
                    setForm({ ...form, fullDescription: e.target.value })
                  }
                  placeholder="Detailed trip overview shown on the package detail page..."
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
                  />
                </div>
              </div>

              {/* Cover Image */}
              <ImageUploader
                folder="packages"
                label="Cover Image *"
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
                <Label htmlFor="pkg-alt">Cover Image Alt Text *</Label>
                <Input
                  id="pkg-alt"
                  value={form.imageAlt}
                  onChange={(e) =>
                    setForm({ ...form, imageAlt: e.target.value })
                  }
                  required
                />
              </div>

              {/* Gallery Builder */}
              <div className="space-y-3 rounded-lg border border-border bg-canvas p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label>Package Gallery ({form.gallery.length})</Label>
                  <div>
                    <input
                      ref={galleryInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={handleGalleryUpload}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={uploadingGallery}
                      onClick={() => galleryInputRef.current?.click()}
                    >
                      {uploadingGallery ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Uploading {galleryProgress}%
                        </>
                      ) : (
                        <>
                          <Upload className="h-3.5 w-3.5" />
                          Upload Gallery Photo
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {uploadingGallery && (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                    <div
                      className="h-full rounded-full bg-teal transition-all duration-150"
                      style={{ width: `${galleryProgress}%` }}
                    />
                  </div>
                )}

                {galleryError && (
                  <p className="text-xs text-red-600">{galleryError}</p>
                )}

                <div className="flex gap-2">
                  <Input
                    value={galleryUrlDraft}
                    onChange={(e) => setGalleryUrlDraft(e.target.value)}
                    placeholder="Or paste image URL and click Add..."
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleAddGalleryUrl}
                  >
                    Add URL
                  </Button>
                </div>

                {form.gallery.length > 0 && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {form.gallery.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="relative h-16 w-24 overflow-hidden rounded-md border border-border bg-white"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Gallery ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeGalleryItem(idx)}
                          aria-label="Remove gallery photo"
                          className="absolute right-1 top-1 rounded-full bg-navy/80 p-0.5 text-white hover:bg-red-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Day-by-Day Itinerary */}
              <div className="space-y-2 rounded-lg border border-border bg-canvas p-4">
                <div className="flex items-center justify-between">
                  <Label>Day-by-Day Itinerary ({form.itinerary.length} Days)</Label>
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
                        className="space-y-2 rounded-md border border-border bg-white p-3"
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
                            placeholder="Day title"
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
                          placeholder="Day activities..."
                          value={item.description}
                          onChange={(e) =>
                            updateItineraryDay(
                              idx,
                              "description",
                              e.target.value
                            )
                          }
                        />
                        <ImageUploader
                          folder="itineraries"
                          label="Day Photo (Optional)"
                          compact
                          imageUrl={item.imageUrl ?? ""}
                          placeholder="Optional day photo URL or upload to Cloudinary"
                          onImageChange={(url) =>
                            updateItineraryDay(idx, "imageUrl", url)
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Status Switches */}
              <div className="flex flex-wrap gap-6 rounded-lg border border-border bg-canvas px-4 py-3">
                <label className="flex items-center gap-2.5 text-sm font-medium">
                  <Switch
                    checked={form.isPublished}
                    onCheckedChange={(checked) =>
                      setForm({ ...form, isPublished: checked })
                    }
                  />
                  <span>Published (Visible on Public Website)</span>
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
          )}
        </DialogContent>
      </Dialog>

      {/* Delete / Archive Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete "${deleteTarget?.title ?? deleteTarget?.name ?? ""}"?`}
        description="If this package has no bookings, it will be permanently deleted. If it is referenced by existing bookings, it will be safely archived (unpublished) instead."
        confirmLabel="Delete / Archive Package"
        loading={deleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
