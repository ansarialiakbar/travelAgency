"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Save } from "lucide-react";
import { z } from "zod";
import { ApiError, apiRequest } from "@/lib/api";
import type { SiteSettingsRecord } from "@/types/api";
import { useAdminUser } from "@/components/admin/admin-shell";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const settingsFormSchema = z.object({
  agencyName: z.string().trim().min(2, "Agency name is required"),
  tagline: z.string().trim().min(2, "Tagline is required"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters"),
  logoUrl: z.string().trim().nullable().optional(),
  whatsappNumber: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine(
      (digits) => digits.length >= 10 && digits.length <= 15,
      "WhatsApp number must contain 10 to 15 digits (country code + number)"
    ),
  phoneDisplay: z.string().trim().min(5, "Display phone number is required"),
  email: z.string().trim().email("Enter a valid email address"),
  address: z.string().trim().min(5, "Office address is required"),
  businessHours: z.string().trim().min(3, "Business hours are required"),
  demoNotice: z.string().trim().nullable().optional(),
});

interface SettingsFormState {
  agencyName: string;
  tagline: string;
  description: string;
  logoUrl: string;
  whatsappNumber: string;
  phoneDisplay: string;
  email: string;
  address: string;
  businessHours: string;
  demoNotice: string;
}

export default function AdminSettingsPage() {
  const adminUser = useAdminUser();
  const [form, setForm] = useState<SettingsFormState>({
    agencyName: "",
    tagline: "",
    description: "",
    logoUrl: "",
    whatsappNumber: "",
    phoneDisplay: "",
    email: "",
    address: "",
    businessHours: "",
    demoNotice: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{
    variant: "error" | "success";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!adminUser) return;
    let active = true;

    apiRequest<{ status: "ok"; settings: SiteSettingsRecord }>("/admin/settings")
      .then((res) => {
        if (!active) return;
        const s = res.settings;
        setForm({
          agencyName: s.agencyName,
          tagline: s.tagline,
          description: s.description,
          logoUrl: s.logoUrl ?? "",
          whatsappNumber: s.whatsappNumber,
          phoneDisplay: s.phoneDisplay,
          email: s.email,
          address: s.address,
          businessHours: s.businessHours,
          demoNotice: s.demoNotice ?? "",
        });
      })
      .catch((err) => {
        if (!active) return;
        setBanner({
          variant: "error",
          message:
            err instanceof ApiError ? err.message : "Failed to load settings",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [adminUser]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBanner(null);

    const parsed = settingsFormSchema.safeParse({
      ...form,
      logoUrl: form.logoUrl.trim() || null,
      demoNotice: form.demoNotice.trim() || null,
    });

    if (!parsed.success) {
      setBanner({
        variant: "error",
        message: parsed.error.issues[0]?.message ?? "Please check all fields",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await apiRequest<{
        status: "ok";
        settings: SiteSettingsRecord;
      }>("/admin/settings", {
        method: "PATCH",
        body: JSON.stringify(parsed.data),
      });
      setForm((prev) => ({
        ...prev,
        whatsappNumber: res.settings.whatsappNumber,
      }));
      setBanner({
        variant: "success",
        message: "Site settings updated successfully.",
      });
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof ApiError ? err.message : "Failed to save settings",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-teal" />
        <span>Loading site settings...</span>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy">
          Site Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Update agency identity, WhatsApp routing number, and public contact
          information.
        </p>
      </div>

      {banner && <StatusBanner variant={banner.variant} message={banner.message} />}

      <Card>
        <CardHeader>
          <CardTitle>Agency &amp; Contact Configuration</CardTitle>
          <CardDescription>
            WhatsApp enquiries use the digits-only international format (for
            example, 919876543210).
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="set-name">Agency Name *</Label>
                <Input
                  id="set-name"
                  value={form.agencyName}
                  onChange={(e) =>
                    setForm({ ...form, agencyName: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-tagline">Tagline *</Label>
                <Input
                  id="set-tagline"
                  value={form.tagline}
                  onChange={(e) =>
                    setForm({ ...form, tagline: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-whatsapp">
                  WhatsApp Number (Country Code + Digits) *
                </Label>
                <Input
                  id="set-whatsapp"
                  value={form.whatsappNumber}
                  onChange={(e) =>
                    setForm({ ...form, whatsappNumber: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-phone">Display Phone Number *</Label>
                <Input
                  id="set-phone"
                  value={form.phoneDisplay}
                  onChange={(e) =>
                    setForm({ ...form, phoneDisplay: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-email">Contact Email *</Label>
                <Input
                  id="set-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-hours">Business Hours *</Label>
                <Input
                  id="set-hours"
                  value={form.businessHours}
                  onChange={(e) =>
                    setForm({ ...form, businessHours: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-address">Office Address *</Label>
              <Input
                id="set-address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                required
              />
            </div>

            <ImageUploader
              folder="branding"
              label="Agency Logo (Optional)"
              imageUrl={form.logoUrl}
              placeholder="Optional logo URL or upload to Cloudinary"
              onImageChange={(url) =>
                setForm((prev) => ({ ...prev, logoUrl: url }))
              }
            />

            <div className="space-y-1.5">
              <Label htmlFor="set-description">Agency Description *</Label>
              <Textarea
                id="set-description"
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-notice">
                Footer / Demo Notice (Optional)
              </Label>
              <Textarea
                id="set-notice"
                rows={2}
                value={form.demoNotice}
                onChange={(e) =>
                  setForm({ ...form, demoNotice: e.target.value })
                }
              />
            </div>

            <div className="pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving Settings...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Settings
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
