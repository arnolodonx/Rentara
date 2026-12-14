"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Package, Search, X, RotateCcw } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

type CategoryItem = {
  id: string;
  name: string;
  slug: string;
};

const PRICE_RANGE_OPTIONS = [
  { value: "", label: "Semua Harga" },
  { value: "under_50k", label: "Di bawah Rp50.000" },
  { value: "50k_100k", label: "Rp50.000 – Rp100.000" },
  { value: "100k_250k", label: "Rp100.000 – Rp250.000" },
  { value: "250k_500k", label: "Rp250.000 – Rp500.000" },
  { value: "above_500k", label: "Di atas Rp500.000" },
];

const AVAILABILITY_OPTIONS = [
  { value: "", label: "Semua Status" },
  { value: "AVAILABLE", label: "Tersedia" },
  { value: "RENTED", label: "Sedang Disewa" },
  { value: "UNAVAILABLE", label: "Tidak Tersedia" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Terbaru" },
  { value: "oldest", label: "Terlama" },
  { value: "price_asc", label: "Harga Termurah" },
  { value: "price_desc", label: "Harga Termahal" },
  { value: "name_asc", label: "Nama Produk A–Z" },
];

const AVAILABILITY_BADGE: Record<string, { label: string; className: string }> = {
  AVAILABLE: { label: "Tersedia", className: "badge-success" },
  RENTED: { label: "Sedang Disewa", className: "badge-info" },
  UNAVAILABLE: { label: "Tidak Tersedia", className: "badge-neutral" },
};

const PRODUCT_STATUS_NOTE: Record<string, string> = {
  DRAFT: "Draft",
  PAUSED: "Dijeda",
  ARCHIVED: "Diarsipkan",
};

function MyProductsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";
  const priceRange = searchParams.get("priceRange") || "";
  const availability = searchParams.get("availability") || "";
  const sort = searchParams.get("sort") || "newest";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);

  const [searchInput, setSearchInput] = useState(q);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [pagination, setPagination] = useState<any>(null);
  const [totalOwned, setTotalOwned] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  const updateUrlParams = useCallback(
    (updates: Record<string, string>, replace = false) => {
      const params = new URLSearchParams(searchParams.toString());

      Object.entries(updates).forEach(([key, value]) => {
        if (value && !(key === "sort" && value === "newest")) {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      });

      if (
        updates.q !== undefined ||
        updates.category !== undefined ||
        updates.priceRange !== undefined ||
        updates.availability !== undefined ||
        updates.sort !== undefined
      ) {
        params.delete("page");
      }

      const qs = params.toString();
      const target = qs ? `/my-products?${qs}` : "/my-products";
      if (replace) {
        router.replace(target);
      } else {
        router.push(target);
      }
    },
    [router, searchParams]
  );

  // Real-time search debounce synced with URL
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === q) return;

    const timer = setTimeout(() => {
      updateUrlParams({ q: trimmed }, true);
    }, 250);

    return () => clearTimeout(timer);
  }, [searchInput, q, updateUrlParams]);

  // Fetch database categories
  useEffect(() => {
    async function loadCategories() {
      try {
        const res = await fetch("/api/v1/categories");
        const json = await res.json();
        if (res.ok && json.data) {
          setCategories(Array.isArray(json.data) ? json.data : []);
        }
      } catch {
        // Keep empty list if categories fail to load
      }
    }
    loadCategories();
  }, []);

  // Fetch owner's products with combined filters
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "12",
      });
      if (q) params.set("q", q);
      if (category) params.set("category", category);
      if (priceRange) params.set("priceRange", priceRange);
      if (availability) params.set("availability", availability);
      if (sort) params.set("sort", sort);

      const res = await fetch(`/api/v1/me/products?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Gagal memuat produk.");
      }

      if (data.data) {
        setProducts(data.data.products || []);
        setPagination(data.data.pagination || null);
        setTotalOwned(data.data.totalOwned ?? 0);
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memuat produk."
      );
    } finally {
      setLoading(false);
    }
  }, [page, q, category, priceRange, availability, sort]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const hasActiveFilters = Boolean(
    q || category || priceRange || availability || (sort && sort !== "newest")
  );

  function handleResetFilters() {
    setSearchInput("");
    router.push("/my-products");
  }

  const categoryOptions = [
    { value: "", label: "Semua Kategori" },
    ...categories.map((c) => ({ value: c.slug, label: c.name })),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-h2">Produk Saya</h1>
          <p className="text-body text-text-secondary">
            Kelola dan pantau barang yang Anda sewakan di Rentara.
          </p>
        </div>
        <Link href="/products/new" className="btn-primary btn-sm self-start sm:self-auto">
          <Plus className="h-4 w-4" /> Tambah Produk
        </Link>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-text-tertiary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari nama barang Anda..."
              aria-label="Cari produk berdasarkan nama barang"
              className="input-field pl-10 pr-9"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  updateUrlParams({ q: "" }, true);
                }}
                aria-label="Hapus kata kunci pencarian"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary hover:text-text-primary p-0.5 rounded"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleResetFilters}
              className="shrink-0 self-start sm:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5 text-brand-600" />
              Reset Filter
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Select
            label="Kategori"
            name="category"
            value={category}
            onChange={(e) => updateUrlParams({ category: e.target.value })}
            options={categoryOptions}
          />
          <Select
            label="Rentang Harga"
            name="priceRange"
            value={priceRange}
            onChange={(e) => updateUrlParams({ priceRange: e.target.value })}
            options={PRICE_RANGE_OPTIONS}
          />
          <Select
            label="Status Produk"
            name="availability"
            value={availability}
            onChange={(e) => updateUrlParams({ availability: e.target.value })}
            options={AVAILABILITY_OPTIONS}
          />
          <Select
            label="Urutkan"
            name="sort"
            value={sort}
            onChange={(e) => updateUrlParams({ sort: e.target.value })}
            options={SORT_OPTIONS}
          />
        </div>

        {!loading && pagination && (
          <div className="flex items-center justify-between text-xs text-text-secondary pt-1 border-t border-border">
            <span>
              Menampilkan <strong className="text-text-primary">{products.length}</strong> dari{" "}
              <strong className="text-text-primary">{pagination.total}</strong> produk
              {hasActiveFilters && totalOwned > 0 ? ` (total ${totalOwned} terdaftar)` : ""}
            </span>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="card p-4 border-status-danger-border bg-status-danger-bg text-sm text-status-danger-text flex items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <Button type="button" variant="secondary" size="sm" onClick={fetchProducts}>
            Coba Lagi
          </Button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-64 rounded-card" />
          ))}
        </div>
      ) : products.length === 0 ? (
        hasActiveFilters || totalOwned > 0 ? (
          <div className="card p-6">
            <EmptyState
              icon={<Search className="h-12 w-12" strokeWidth={1.5} />}
              title="Produk tidak ditemukan"
              description="Tidak ada produk yang cocok dengan kata kunci atau filter yang dipilih."
              action={{ label: "Reset Pencarian & Filter", onClick: handleResetFilters }}
            />
          </div>
        ) : (
          <EmptyState
            icon={<Package className="h-12 w-12" strokeWidth={1.5} />}
            title="Belum ada produk"
            description="Mulai sewakan barang Anda ke mahasiswa lain."
            action={{ label: "Tambah Produk", href: "/products/new" }}
          />
        )
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5">
            {products.map((product: any) => {
              const availabilityBadge =
                AVAILABILITY_BADGE[product.availabilityStatus] ??
                AVAILABILITY_BADGE.UNAVAILABLE;
              const statusNote = PRODUCT_STATUS_NOTE[product.status];

              return (
                <div key={product.id} className="space-y-2">
                  <ProductCard product={product} />
                  <div className="flex items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={availabilityBadge.className}>
                        {availabilityBadge.label}
                      </span>
                      {statusNote && (
                        <span className="text-[11px] text-text-tertiary">
                          ({statusNote})
                        </span>
                      )}
                    </div>
                    <Link
                      href={`/products/${product.slug}/edit`}
                      className="text-xs font-medium text-brand-600 hover:underline shrink-0"
                    >
                      Edit Produk
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
          {pagination && (
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
            />
          )}
        </>
      )}
    </div>
  );
}

export default function MyProductsPage() {
  return (
    <Suspense fallback={<div className="skeleton h-64 rounded-card" />}>
      <MyProductsContent />
    </Suspense>
  );
}
