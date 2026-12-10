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

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) =>
      val.length === 0 ||
      val.startsWith("https://") ||
      val.startsWith("http://"),
    "Social link URLs must start with https:// or http://"
  );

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
  heroTitle: z.string().trim().max(255).nullable().optional(),
  heroDescription: z.string().trim().max(2000).nullable().optional(),
  aboutDescription: z.string().trim().max(5000).nullable().optional(),
  socialInstagram: optionalUrlSchema,
  socialFacebook: optionalUrlSchema,
  socialYoutube: optionalUrlSchema,
  socialLinkedin: optionalUrlSchema,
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
  heroTitle: string;
  heroDescription: string;
  aboutDescription: string;
  socialInstagram: string;
  socialFacebook: string;
  socialYoutube: string;
  socialLinkedin: string;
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
    heroTitle: "",
    heroDescription: "",
    aboutDescription: "",
    socialInstagram: "",
    socialFacebook: "",
    socialYoutube: "",
    socialLinkedin: "",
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
          heroTitle: s.heroTitle ?? "",
          heroDescription: s.heroDescription ?? "",
          aboutDescription: s.aboutDescription ?? "",
          socialInstagram: s.socialLinks?.instagram ?? "",
          socialFacebook: s.socialLinks?.facebook ?? "",
          socialYoutube: s.socialLinks?.youtube ?? "",
          socialLinkedin: s.socialLinks?.linkedin ?? "",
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
      heroTitle: form.heroTitle.trim() || null,
      heroDescription: form.heroDescription.trim() || null,
      aboutDescription: form.aboutDescription.trim() || null,
      demoNotice: form.demoNotice.trim() || null,
    });

    if (!parsed.success) {
      setBanner({
        variant: "error",
        message: parsed.error.issues[0]?.message ?? "Please check all fields",
      });
      return;
    }

    const socialLinks: Record<string, string> = {};
    if (parsed.data.socialInstagram)
      socialLinks.instagram = parsed.data.socialInstagram;
    if (parsed.data.socialFacebook)
      socialLinks.facebook = parsed.data.socialFacebook;
    if (parsed.data.socialYoutube) socialLinks.youtube = parsed.data.socialYoutube;
    if (parsed.data.socialLinkedin)
      socialLinks.linkedin = parsed.data.socialLinkedin;

    const payload = {
      agencyName: parsed.data.agencyName,
      tagline: parsed.data.tagline,
      description: parsed.data.description,
      logoUrl: parsed.data.logoUrl,
      whatsappNumber: parsed.data.whatsappNumber,
      phoneDisplay: parsed.data.phoneDisplay,
      email: parsed.data.email,
      address: parsed.data.address,
      businessHours: parsed.data.businessHours,
      heroTitle: parsed.data.heroTitle,
      heroDescription: parsed.data.heroDescription,
      aboutDescription: parsed.data.aboutDescription,
      socialLinks,
      demoNotice: parsed.data.demoNotice,
    };

    setSaving(true);
    try {
      const res = await apiRequest<{
        status: "ok";
        settings: SiteSettingsRecord;
      }>("/admin/settings", {
        method: "PATCH",
        body: JSON.stringify(payload),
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
              <Label htmlFor="set-description">
                Short Agency Description (Footer &amp; SEO) *
              </Label>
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

            <div className="space-y-4 rounded-lg border border-border bg-canvas p-4">
              <p className="text-sm font-semibold text-navy">
                Homepage Hero &amp; About Content
              </p>

              <div className="space-y-1.5">
                <Label htmlFor="set-hero-title">Hero Heading</Label>
                <Input
                  id="set-hero-title"
                  placeholder="Explore the World, One Journey at a Time."
                  value={form.heroTitle}
                  onChange={(e) =>
                    setForm({ ...form, heroTitle: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-hero-desc">Hero Description</Label>
                <Textarea
                  id="set-hero-desc"
                  rows={2}
                  placeholder="Discover unforgettable destinations, carefully planned holidays..."
                  value={form.heroDescription}
                  onChange={(e) =>
                    setForm({ ...form, heroDescription: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-about-desc">
                  About Section Copy (Homepage &amp; /about)
                </Label>
                <Textarea
                  id="set-about-desc"
                  rows={4}
                  placeholder="Tell travellers about your agency story and planning approach..."
                  value={form.aboutDescription}
                  onChange={(e) =>
                    setForm({ ...form, aboutDescription: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-4 rounded-lg border border-border bg-canvas p-4">
              <p className="text-sm font-semibold text-navy">
                Social Media Links (Optional)
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="set-ig">Instagram URL</Label>
                  <Input
                    id="set-ig"
                    type="url"
                    placeholder="https://instagram.com/..."
                    value={form.socialInstagram}
                    onChange={(e) =>
                      setForm({ ...form, socialInstagram: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-fb">Facebook URL</Label>
                  <Input
                    id="set-fb"
                    type="url"
                    placeholder="https://facebook.com/..."
                    value={form.socialFacebook}
                    onChange={(e) =>
                      setForm({ ...form, socialFacebook: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-yt">YouTube URL</Label>
                  <Input
                    id="set-yt"
                    type="url"
                    placeholder="https://youtube.com/@..."
                    value={form.socialYoutube}
                    onChange={(e) =>
                      setForm({ ...form, socialYoutube: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-li">LinkedIn URL</Label>
                  <Input
                    id="set-li"
                    type="url"
                    placeholder="https://linkedin.com/company/..."
                    value={form.socialLinkedin}
                    onChange={(e) =>
                      setForm({ ...form, socialLinkedin: e.target.value })
                    }
                  />
                </div>
              </div>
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
