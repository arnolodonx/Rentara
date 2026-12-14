"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonCard } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function MarketplaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<any[]>([]);
  const [pagination, setPagination] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);
  const [productsError, setProductsError] = useState("");

  // Read URL parameters
  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";
  const condition = searchParams.get("condition") || "";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const location = searchParams.get("location") || "";
  const sort = searchParams.get("sort") || "newest";
  const page = Math.max(
    1,
    parseInt(searchParams.get("page") || "1", 10) || 1
  );

  const [searchInput, setSearchInput] = useState(q);
  const [minPriceInput, setMinPriceInput] = useState(minPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(maxPrice);
  const [locationInput, setLocationInput] = useState(location);

  // Synchronize filter inputs with URL
  useEffect(() => {
    setSearchInput(q);
    setMinPriceInput(minPrice);
    setMaxPriceInput(maxPrice);
    setLocationInput(location);
  }, [q, minPrice, maxPrice, location]);

  // Fetch products
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setProductsError("");

    try {
      const params = new URLSearchParams();

      if (q) params.set("q", q);
      if (category) params.set("category", category);
      if (condition) params.set("condition", condition);
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);
      if (location) params.set("location", location);
      if (sort) params.set("sort", sort);

      params.set("page", String(page));
      params.set("limit", "12");

      const res = await fetch(`/api/v1/products?${params}`);

      if (!res.ok) {
        throw new Error(`HTTP error: ${res.status}`);
      }

      const data = await res.json();

      if (data.data) {
        setProducts(data.data.products || []);
        setPagination(data.data.pagination || null);
      } else {
        throw new Error(data.message || "Invalid API response");
      }
    } catch (err) {
      console.error("Failed to fetch products:", err);
      setProductsError(
        "Produk gagal dimuat. Periksa koneksi internet dan coba lagi."
      );
    } finally {
      setLoading(false);
    }
  }, [q, category, condition, minPrice, maxPrice, location, sort, page]);

  // Fetch categories
  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/categories");

      if (!res.ok) {
        throw new Error(`HTTP error: ${res.status}`);
      }

      const data = await res.json();

      if (data.data) {
        setCategories(data.data);
      }
    } catch (err) {
      console.error("Failed to fetch categories:", err);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // Update URL parameters
  function updateParams(updates: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(updates).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });

    if (
      updates.q !== undefined ||
      updates.category !== undefined ||
      updates.condition !== undefined ||
      updates.minPrice !== undefined ||
      updates.maxPrice !== undefined ||
      updates.location !== undefined ||
      updates.sort !== undefined
    ) {
      params.delete("page");
    }

    const queryString = params.toString();
    router.push(
      queryString ? `/marketplace?${queryString}` : "/marketplace"
    );
  }

  // Handle search submission
  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    updateParams({ q: searchInput.trim() });
  }

  function handleApplyExtraFilters(e: React.FormEvent) {
    e.preventDefault();
    updateParams({
      minPrice: minPriceInput.trim(),
      maxPrice: maxPriceInput.trim(),
      location: locationInput.trim(),
    });
  }

  function resetAllFilters() {
    setSearchInput("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setLocationInput("");
    router.push("/marketplace");
  }

  const hasActiveFilters = Boolean(
    q || category || condition || minPrice || maxPrice || location
  );

  const conditionOptions = [
    { value: "", label: "Semua Kondisi" },
    { value: "NEW", label: "Baru" },
    { value: "LIKE_NEW", label: "Seperti Baru" },
    { value: "GOOD", label: "Baik" },
    { value: "FAIR", label: "Cukup" },
  ];

  // Sorting options
  const sortOptions = [
    { value: "newest", label: "Terbaru" },
    { value: "oldest", label: "Terlama" },
    { value: "price_asc", label: "Harga: Rendah ke Tinggi" },
    { value: "price_desc", label: "Harga: Tinggi ke Rendah" },
    { value: "popular", label: "Paling Populer" },
  ];

  return (
    <div className="container-page py-6 md:py-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-h1 mb-1">Marketplace</h1>
        <p className="text-body text-text-secondary">
          Temukan perlengkapan yang Anda butuhkan dari mahasiswa lain.
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <form onSubmit={handleSearch} className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-tertiary" />

          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari kamera, proyektor, speaker..."
            className="input-field pl-10"
          />
        </form>

        <div className="flex gap-3">
          <Select
            options={sortOptions}
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value })}
            className="w-auto min-w-[160px]"
          />

          <Button
            variant="secondary"
            onClick={() => setFilterOpen(!filterOpen)}
            leftIcon={<SlidersHorizontal className="h-4 w-4" />}
            className="sm:hidden"
          >
            Filter
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-6">
        {/* Sidebar Filters */}
        <aside
          className={cn(
            "w-full sm:w-56 shrink-0 space-y-4",
            filterOpen ? "block" : "hidden sm:block"
          )}
        >
          <div>
            <h3 className="text-label mb-2">Kategori</h3>

            <div className="space-y-1">
              <button
                onClick={() => updateParams({ category: "" })}
                className={cn(
                  "block w-full text-left text-sm px-3 py-1.5 rounded-lg transition-colors",
                  !category
                    ? "bg-brand-50 text-brand-700 font-medium"
                    : "text-text-secondary hover:bg-surface-tertiary"
                )}
              >
                Semua Kategori
              </button>

              {categories.map((cat: any) => (
                <button
                  key={cat.id}
                  onClick={() => updateParams({ category: cat.slug })}
                  className={cn(
                    "block w-full text-left text-sm px-3 py-1.5 rounded-lg transition-colors",
                    category === cat.slug
                      ? "bg-brand-50 text-brand-700 font-medium"
                      : "text-text-secondary hover:bg-surface-tertiary"
                  )}
                >
                  {cat.name}

                  {cat._count?.products > 0 && (
                    <span className="text-text-tertiary ml-1">
                      ({cat._count.products})
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={resetAllFilters}
              leftIcon={<X className="h-3 w-3" />}
            >
              Reset Filter
            </Button>
          )}

          {/* Kondisi */}
          <div className="pt-2 border-t border-border">
            <Select
              label="Kondisi Barang"
              value={condition}
              onChange={(e) => updateParams({ condition: e.target.value })}
              options={conditionOptions}
            />
          </div>

          {/* Rentang Harga & Lokasi */}
          <form onSubmit={handleApplyExtraFilters} className="space-y-3 pt-2 border-t border-border">
            <div>
              <p className="text-label mb-1.5">Harga / Hari (Rp)</p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={minPriceInput}
                  onChange={(e) => setMinPriceInput(e.target.value)}
                  placeholder="Min"
                  className="input-field py-1.5 text-xs"
                  aria-label="Harga minimum"
                />
                <input
                  type="number"
                  min={0}
                  value={maxPriceInput}
                  onChange={(e) => setMaxPriceInput(e.target.value)}
                  placeholder="Maks"
                  className="input-field py-1.5 text-xs"
                  aria-label="Harga maksimum"
                />
              </div>
            </div>
            <Input
              label="Lokasi / Kampus"
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              placeholder="Contoh: Depok, ITB"
              className="py-1.5 text-xs"
            />
            <Button type="submit" variant="secondary" size="sm" className="w-full">
              Terapkan Filter
            </Button>
          </form>
        </aside>

        {/* Product Grid */}
        <div className="flex-1 min-w-0">
          {/* Active Filters */}
          {hasActiveFilters && (
            <div className="flex flex-wrap gap-2 mb-4">
              {q && (
                <span className="badge-info flex items-center gap-1">
                  Pencarian: &quot;{q}&quot;

                  <button
                    type="button"
                    aria-label="Hapus pencarian"
                    onClick={() => {
                      setSearchInput("");
                      updateParams({ q: "" });
                    }}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}

              {category && (
                <span className="badge-info flex items-center gap-1">
                  {categories.find((c: any) => c.slug === category)?.name ||
                    category}

                  <button
                    type="button"
                    aria-label="Hapus filter kategori"
                    onClick={() => updateParams({ category: "" })}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}

              {condition && (
                <span className="badge-info flex items-center gap-1">
                  Kondisi: {conditionOptions.find((o) => o.value === condition)?.label || condition}
                  <button
                    type="button"
                    aria-label="Hapus filter kondisi"
                    onClick={() => updateParams({ condition: "" })}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}

              {(minPrice || maxPrice) && (
                <span className="badge-info flex items-center gap-1">
                  Harga: {minPrice ? `Rp ${Number(minPrice).toLocaleString("id-ID")}` : "0"} –{" "}
                  {maxPrice ? `Rp ${Number(maxPrice).toLocaleString("id-ID")}` : "∞"}
                  <button
                    type="button"
                    aria-label="Hapus filter harga"
                    onClick={() => {
                      setMinPriceInput("");
                      setMaxPriceInput("");
                      updateParams({ minPrice: "", maxPrice: "" });
                    }}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}

              {location && (
                <span className="badge-info flex items-center gap-1">
                  Lokasi: {location}
                  <button
                    type="button"
                    aria-label="Hapus filter lokasi"
                    onClick={() => {
                      setLocationInput("");
                      updateParams({ location: "" });
                    }}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
            </div>
          )}

          {/* Loading State */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5">
              {Array.from({ length: 8 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : productsError ? (
            /* Error State */
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <p>{productsError}</p>

              <Button
                variant="secondary"
                size="sm"
                onClick={fetchProducts}
                className="mt-3"
              >
                Coba Lagi
              </Button>
            </div>
          ) : products.length === 0 ? (
            /* Empty State */
            <EmptyState
              title="Tidak ada produk ditemukan"
              description="Coba ubah kata kunci pencarian atau filter kategori."
              action={
                hasActiveFilters
                  ? {
                      label: "Reset Filter",
                      onClick: resetAllFilters,
                    }
                  : undefined
              }
            />
          ) : (
            /* Products */
            <>
              <p className="text-caption text-text-tertiary mb-4">
                Menampilkan {products.length} dari {pagination?.total || 0} produk
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5">
                {products.map((product: any) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {pagination && (
                <div className="mt-8">
                  <Pagination
                    currentPage={pagination.page}
                    totalPages={pagination.totalPages}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-8">
          <div className="skeleton h-96 rounded-card" />
        </div>
      }
    >
      <MarketplaceContent />
    </Suspense>
  );
}
