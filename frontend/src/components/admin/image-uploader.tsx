"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { ImageIcon, Loader2, Upload } from "lucide-react";
import { ApiError, uploadAdminImage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ImageUploaderProps {
  folder: "destinations" | "packages" | "general";
  imageUrl: string;
  onImageChange: (url: string, publicId: string | null) => void;
  error?: string;
}

export function ImageUploader({
  folder,
  imageUrl,
  onImageChange,
  error,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setUploading(true);
    try {
      const uploaded = await uploadAdminImage(file, folder);
      onImageChange(uploaded.url, uploaded.publicId);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : "Failed to upload image. Please try again.";
      setUploadError(message);
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  return (
    <div className="space-y-2.5">
      <Label>Image</Label>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-canvas p-3 sm:flex-row sm:items-center">
        <div className="relative flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt="Preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <ImageIcon
              className="h-6 w-6 text-muted-foreground"
              aria-hidden="true"
            />
          )}
        </div>

        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleFileChange}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Upload to Cloudinary
                </>
              )}
            </Button>
            <span className="text-xs text-muted-foreground">
              JPEG, PNG, WebP, or AVIF (max 5 MB)
            </span>
          </div>

          <Input
            type="text"
            placeholder="/images/dest-kashmir.jpg or https://res.cloudinary.com/..."
            value={imageUrl}
            onChange={(e) => onImageChange(e.target.value, null)}
          />
        </div>
      </div>

      {(uploadError || error) && (
        <p className="text-xs text-red-600">{uploadError ?? error}</p>
      )}
    </div>
  );
}
