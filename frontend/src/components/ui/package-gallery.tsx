"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Expand, Images } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

interface PackageGalleryProps {
  coverImage: string;
  coverAlt: string;
  gallery?: string[];
  packageName: string;
}

export function PackageGallery({
  coverImage,
  coverAlt,
  gallery = [],
  packageName,
}: PackageGalleryProps) {
  const images = Array.from(
    new Set([coverImage, ...gallery].filter((url) => Boolean(url?.trim())))
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const safeIndex = activeIndex < images.length ? activeIndex : 0;
  const activeUrl = images[safeIndex] ?? coverImage;
  const activeAlt =
    safeIndex === 0 ? coverAlt : `${packageName} gallery photo ${safeIndex + 1}`;
  const hasMultiple = images.length > 1;

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % images.length);
  };

  return (
    <div className="space-y-3">
      {/* Main Image Frame */}
      <div className="group relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-slate-100">
        <Image
          src={activeUrl}
          alt={activeAlt}
          fill
          priority={safeIndex === 0}
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
        />

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-navy/75 text-white transition-colors hover:bg-navy"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-navy/75 text-white transition-colors hover:bg-navy"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        )}

        <div className="absolute bottom-3 right-3 flex items-center gap-2">
          {hasMultiple && (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-navy/80 px-2.5 py-1 text-xs font-medium text-white">
              <Images className="h-3.5 w-3.5 text-teal-soft" aria-hidden="true" />
              {safeIndex + 1} / {images.length}
            </span>
          )}
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Open full-size photo preview"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-navy/80 text-white transition-colors hover:bg-navy"
          >
            <Expand className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Thumbnail Strip */}
      {hasMultiple && (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {images.map((url, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`View photo ${idx + 1}`}
                aria-pressed={isSelected}
                className={cn(
                  "relative aspect-[16/10] cursor-pointer overflow-hidden rounded-lg border-2 bg-slate-100 transition-all",
                  isSelected
                    ? "border-teal ring-2 ring-teal/30"
                    : "border-transparent opacity-75 hover:opacity-100"
                )}
              >
                <Image
                  src={url}
                  alt={`${packageName} thumbnail ${idx + 1}`}
                  fill
                  sizes="120px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Lightbox Dialog */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-4xl border-none bg-navy p-3 sm:p-4">
          <DialogTitle className="sr-only">
            {packageName} photo {safeIndex + 1} of {images.length}
          </DialogTitle>
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-slate-900">
            <Image
              src={activeUrl}
              alt={activeAlt}
              fill
              sizes="(max-width: 1024px) 95vw, 896px"
              className="object-contain"
            />
            {hasMultiple && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
          {hasMultiple && (
            <p className="text-center text-xs text-slate-300">
              {packageName} &bull; Photo {safeIndex + 1} of {images.length}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
