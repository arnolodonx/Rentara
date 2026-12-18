"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Package, Search, ShieldAlert, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { SkeletonCard } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { formatRupiah, formatRelative, productStatusLabels } from "@/lib/utils";

type AdminProduct = {
  id: string;
  title: string;
  slug: string;
  status: "DRAFT" | "ACTIVE" | "PAUSED" | "ARCHIVED";
  pricePerDay: number;
  moderationNote?: string | null;
  createdAt: string;
  owner: { id: string; name: string; email: string; universityName?: string | null };
  category: { id: string; name: string };
  images: { url: string }[];
  _count: { bookings: number };
};

function AdminProductsContent() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const page = parseInt(searchParams.get("page") || "1", 10);

  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");

  const [selectedProduct, setSelectedProduct] = useState<AdminProduct | null>(null);
  const [targetStatus, setTargetStatus] = useState<"ACTIVE" | "PAUSED" | "ARCHIVED">("PAUSED");
  const [moderationNote, setModerationNote] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (appliedSearch) params.set("q", appliedSearch);
      const res = await fetch(`/api/v1/admin/products?${params}`);
      const json = await res.json();
      setProducts(json.data?.products || []);
      setTotalPages(json.data?.pagination?.totalPages || 1);
    } catch {
      toast({ type: "error", title: "Gagal memuat daftar produk." });
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, appliedSearch, toast]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  function openModerationModal(product: AdminProduct) {
    setSelectedProduct(product);
    setTargetStatus(product.status === "ACTIVE" ? "PAUSED" : "ACTIVE");
    setModerationNote(product.moderationNote || "");
  }

  async function handleModerate() {
    if (!selectedProduct) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/admin/products/${selectedProduct.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: targetStatus,
          moderationNote: moderationNote.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || "Gagal memperbarui status produk.");
      toast({ type: "success", title: "Status moderasi produk berhasil diperbarui." });
      setSelectedProduct(null);
      fetchProducts();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memperbarui status produk.";
      toast({ type: "error", title: msg });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Moderasi Produk</h1>
          <p className="text-text-secondary mt-1">Tinjau listing peralatan mahasiswa dan kelola status tayangnya.</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedSearch(searchQuery.trim());
          }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="h-4 w-4 text-text-tertiary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari produk atau pemilik..."
              className="input-field pl-9 w-56 sm:w-64"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm">Cari</Button>
        </form>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-1 border-b border-border-primary overflow-x-auto">
        {[
          { label: "Semua", value: "ALL" },
          { label: "Aktif", value: "ACTIVE" },
          { label: "Dijeda", value: "PAUSED" },
          { label: "Diarsipkan", value: "ARCHIVED" },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatusFilter(tab.value)}
            className={`px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              statusFilter === tab.value
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={<Package className="h-12 w-12" strokeWidth={1.5} />}
          title="Tidak ada produk ditemukan"
          description="Coba ubah filter status atau kata kunci pencarian."
        />
      ) : (
        <div className="space-y-3">
          {products.map((product) => (
            <div key={product.id} className="card p-4 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-16 h-16 rounded-lg bg-surface-secondary overflow-hidden shrink-0">
                {product.images[0] ? (
                  <img
                    src={product.images[0].url}
                    alt={product.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-text-tertiary text-xs">
                    Foto
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-semibold text-text-primary truncate">{product.title}</h2>
                  <Badge
                    variant={
                      product.status === "ACTIVE"
                        ? "success"
                        : product.status === "PAUSED"
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {productStatusLabels[product.status] || product.status}
                  </Badge>
                </div>
                <p className="text-sm text-text-secondary">
                  {product.category.name} · {formatRupiah(product.pricePerDay)}/hari · {product._count.bookings} booking
                </p>
                <p className="text-xs text-text-tertiary">
                  Pemilik: {product.owner.name} ({product.owner.email})
                  {product.owner.universityName ? ` · ${product.owner.universityName}` : ""} · {formatRelative(product.createdAt)}
                </p>
                {product.moderationNote && (
                  <p className="text-xs text-status-warning-text bg-status-warning-bg px-2 py-1 rounded inline-block mt-1">
                    Catatan moderasi: {product.moderationNote}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href={`/products/${product.slug}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border-primary text-xs font-medium text-text-secondary hover:text-text-primary"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Lihat
                </Link>
                <Button size="sm" variant="secondary" onClick={() => openModerationModal(product)}>
                  <ShieldAlert className="h-3.5 w-3.5 mr-1.5" /> Moderasi
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && <Pagination totalPages={totalPages} currentPage={page} />}

      <Modal
        open={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title="Moderasi Status Produk"
      >
        {selectedProduct && (
          <div className="space-y-4">
            <p className="text-sm text-text-secondary">
              Produk: <span className="font-medium text-text-primary">{selectedProduct.title}</span>
            </p>
            <Select
              label="Status Listing"
              value={targetStatus}
              onChange={(e) => setTargetStatus(e.target.value as "ACTIVE" | "PAUSED" | "ARCHIVED")}
              options={[
                { value: "ACTIVE", label: "Aktif (Ditampilkan di Marketplace)" },
                { value: "PAUSED", label: "Dijeda (Disembunyikan Sementara)" },
                { value: "ARCHIVED", label: "Diarsipkan (Dinonaktifkan Permanen)" },
              ]}
            />
            <Textarea
              label="Catatan Moderasi (opsional)"
              value={moderationNote}
              onChange={(e) => setModerationNote(e.target.value)}
              placeholder="Jelaskan alasan perubahan status untuk pemilik produk..."
              rows={3}
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setSelectedProduct(null)}>Batal</Button>
              <Button onClick={handleModerate} loading={saving}>Simpan Status</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<SkeletonCard />}>
      <AdminProductsContent />
    </Suspense>
  );
}
