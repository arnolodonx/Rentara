import { Package } from "lucide-react";

interface BrandLoaderProps {
  label?: string;
}

export function BrandLoader({ label = "Memuat Rentara..." }: BrandLoaderProps) {
  return (
    <div
      className="flex flex-col items-center justify-center min-h-[60vh] gap-5 px-4"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="relative flex items-center justify-center">
        <span
          className="absolute h-20 w-20 rounded-2xl bg-brand-200/60 animate-ping"
          aria-hidden="true"
        />
        <div className="relative h-16 w-16 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-card-hover flex items-center justify-center animate-float">
          <Package className="h-8 w-8" aria-hidden="true" />
        </div>
      </div>

      <div className="text-center space-y-1.5">
        <p className="text-lg font-bold tracking-tight text-brand-700">
          Rentara
        </p>
        <p className="text-caption text-text-secondary">{label}</p>
      </div>

      <div
        className="w-44 h-1.5 rounded-full bg-brand-100 overflow-hidden"
        aria-hidden="true"
      >
        <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-brand-400 via-brand-600 to-brand-400 animate-loading-bar" />
      </div>
    </div>
  );
}
