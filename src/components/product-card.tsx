
import Link from "next/link";
import { formatRupiah } from "@/lib/utils";
import { MapPin, ShieldCheck } from "lucide-react";

interface ProductCardProps {
  product: {
    id: string;
    slug: string;
    title: string;
    pricePerDay: number;
    depositAmount: number;
    location: string;
    condition: string;
    images: { url: string }[];
    category: { name: string };
    owner: { name: string };
  };
}

const conditionLabel: Record<string, string> = {
  NEW: "Baru",
  LIKE_NEW: "Seperti Baru",
  GOOD: "Baik",
  FAIR: "Cukup",
};

export function ProductCard({ product }: ProductCardProps) {
  const imageUrl = product.images?.[0]?.url || "/placeholder-product.svg";
  const condition = conditionLabel[product.condition] || product.condition;

  return (
    <Link
      href={`/products/${product.slug}`}
      aria-label={`Lihat detail produk ${product.title}`}
      className="card-hover group block overflow-hidden"
    >
      <div className="aspect-[4/3] relative overflow-hidden rounded-t-card bg-surface-tertiary">
        <img
          src={imageUrl}
          alt={`Foto ${product.title}`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />

        <span className="absolute top-2 left-2 badge bg-white/90 text-text-primary text-xs backdrop-blur-sm">
          {product.category.name}
        </span>
      </div>

      <div className="p-4">
        <h3 className="text-sm font-medium text-text-primary line-clamp-2 mb-1 group-hover:text-brand-600 transition-colors">
          {product.title}
        </h3>

        <div className="flex items-center gap-1 text-text-tertiary mb-3">
          <MapPin className="h-3 w-3 shrink-0" />
          <span className="text-xs truncate">{product.location}</span>
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <div>
            <span className="text-base font-semibold text-brand-700">
              {formatRupiah(product.pricePerDay)}
            </span>
            <span className="text-xs text-text-tertiary"> /hari</span>
          </div>

          <span className="text-xs text-text-tertiary whitespace-nowrap">
            {condition}
          </span>
        </div>

        {product.depositAmount > 0 && (
          <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-border-subtle text-text-tertiary">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span className="text-xs">
              Deposit {formatRupiah(product.depositAmount)}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
