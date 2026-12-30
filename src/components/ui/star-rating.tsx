"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating: number;
  max?: number;
  size?: "sm" | "md" | "lg";
  interactive?: boolean;
  onChange?: (value: number) => void;
  className?: string;
}

const sizes = { sm: "h-3.5 w-3.5", md: "h-5 w-5", lg: "h-6 w-6" };

export function StarRating({
  rating,
  max = 5,
  size = "md",
  interactive = false,
  onChange,
  className,
}: StarRatingProps) {
  return (
    <div
      className={cn("flex items-center gap-0.5", className)}
      role={interactive ? "radiogroup" : "img"}
      aria-label={`Rating ${rating} dari ${max}`}
    >
      {Array.from({ length: max }).map((_, i) => {
        const filled = i < rating;
        return interactive ? (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={i + 1 === rating}
            onClick={() => onChange?.(i + 1)}
            className="p-0.5 hover:scale-110 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
            aria-label={`${i + 1} bintang`}
          >
            <Star
              className={cn(
                sizes[size],
                filled ? "fill-amber-400 text-amber-400" : "text-gray-300"
              )}
            />
          </button>
        ) : (
          <Star
            key={i}
            className={cn(
              sizes[size],
              filled ? "fill-amber-400 text-amber-400" : "text-gray-300"
            )}
          />
        );
      })}
    </div>
  );
}
