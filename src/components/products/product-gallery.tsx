"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProductGalleryProps {
  title: string;
  images: { id: string; url: string }[];
}

export function ProductGallery({ title, images }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="aspect-[4/3] rounded-card overflow-hidden bg-surface-tertiary flex items-center justify-center text-text-tertiary">
        Belum ada foto
      </div>
    );
  }

  const currentImage = images[activeIndex] ?? images[0];

  function goPrev() {
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
  }

  function goNext() {
    setActiveIndex((prev) => (prev + 1) % images.length);
  }

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] rounded-card overflow-hidden bg-surface-tertiary group">
        <img
          src={currentImage.url}
          alt={`${title} — foto ${activeIndex + 1}`}
          decoding="async"
          fetchPriority={activeIndex === 0 ? "high" : "auto"}
          className="w-full h-full object-cover"
        />
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Foto sebelumnya"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-text-primary shadow-sm flex items-center justify-center opacity-85 hover:opacity-100 transition-opacity"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Foto berikutnya"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-text-primary shadow-sm flex items-center justify-center opacity-85 hover:opacity-100 transition-opacity"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/60 text-white text-xs font-medium">
              {activeIndex + 1} / {images.length}
            </span>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActiveIndex(i)}
              aria-label={`Pilih foto ${i + 1}`}
              className={cn(
                "w-20 h-20 rounded-lg overflow-hidden shrink-0 border-2 transition-colors",
                i === activeIndex ? "border-brand-600" : "border-border opacity-75 hover:opacity-100"
              )}
            >
              <img
                src={img.url}
                alt={`${title} thumbnail ${i + 1}`}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
