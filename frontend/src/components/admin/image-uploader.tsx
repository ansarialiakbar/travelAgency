"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { ImageIcon, Loader2, RefreshCw, Trash2, Upload } from "lucide-react";
import {
  ApiError,
  deleteAdminImage,
  uploadAdminImageWithProgress,
  type UploadFolder,
} from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

interface ImageUploaderProps {
  folder: UploadFolder;
  imageUrl: string;
  imagePublicId?: string | null;
  onImageChange: (url: string, publicId: string | null) => void;
  label?: string;
  placeholder?: string;
  allowRemove?: boolean;
  compact?: boolean;
  error?: string;
}

export function ImageUploader({
  folder,
  imageUrl,
  imagePublicId,
  onImageChange,
  label = "Image",
  placeholder = "/images/dest-kashmir.jpg or https://res.cloudinary.com/...",
  allowRemove = true,
  compact = false,
  error,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  // Tracks unsaved session uploads so replacing/removing before saving cleans up orphaned temp uploads
  const sessionUploadIdRef = useRef<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const cleanupUnsavedSessionImage = async (candidatePublicId?: string | null) => {
    const publicIdToDelete =
      candidatePublicId && candidatePublicId === sessionUploadIdRef.current
        ? candidatePublicId
        : sessionUploadIdRef.current;

    if (!publicIdToDelete) return;
    sessionUploadIdRef.current = null;

    try {
      await deleteAdminImage(publicIdToDelete);
    } catch {
      // Non-fatal: do not block UI flow if temporary upload cleanup fails
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadError(null);

    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
      setUploadError(
        "Unsupported file format. Please choose a JPEG, PNG, WebP, or AVIF image."
      );
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      setUploadError(
        `File is too large (${sizeMb} MB). Maximum allowed size is 5 MB.`
      );
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      const uploaded = await uploadAdminImageWithProgress(
        file,
        folder,
        (percent) => setProgress(percent)
      );

      // Clean up a previously uploaded *unsaved* temporary asset if replaced mid-edit
      if (
        sessionUploadIdRef.current &&
        sessionUploadIdRef.current !== uploaded.publicId
      ) {
        void cleanupUnsavedSessionImage(sessionUploadIdRef.current);
      }

      sessionUploadIdRef.current = uploaded.publicId;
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

  const handleRemove = () => {
    setUploadError(null);
    void cleanupUnsavedSessionImage(imagePublicId);
    onImageChange("", null);
  };

  const hasImage = Boolean(imageUrl.trim());

  return (
    <div className="space-y-2">
      {label && <Label>{label}</Label>}

      <div
        className={`flex flex-col gap-3 rounded-lg border border-border bg-canvas sm:flex-row sm:items-center ${
          compact ? "p-2.5" : "p-3"
        }`}
      >
        <div
          className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white ${
            compact ? "h-14 w-20" : "h-20 w-28"
          }`}
        >
          {hasImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt="Preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <ImageIcon
              className="h-5 w-5 text-muted-foreground"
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
                  Uploading {progress}%
                </>
              ) : hasImage ? (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Replace Image
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Upload Image
                </>
              )}
            </Button>

            {allowRemove && hasImage && !uploading && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-red-600 hover:bg-red-50 hover:text-red-700"
                onClick={handleRemove}
              >
                <Trash2 className="h-4 w-4" />
                Remove
              </Button>
            )}

            <span className="text-xs text-muted-foreground">
              JPEG, PNG, WebP, or AVIF (max 5 MB)
            </span>
          </div>

          {uploading && (
            <div className="space-y-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                <div
                  className="h-full rounded-full bg-teal transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-[11px] font-medium text-teal-dark">
                Uploading to Cloudinary... {progress}%
              </p>
            </div>
          )}

          <Input
            type="text"
            placeholder={placeholder}
            value={imageUrl}
            onChange={(e) => {
              setUploadError(null);
              onImageChange(e.target.value, null);
            }}
          />
        </div>
      </div>

      {(uploadError || error) && (
        <p className="text-xs text-red-600">{uploadError ?? error}</p>
      )}
    </div>
  );
}
