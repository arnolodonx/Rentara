"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { Plus, Package } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { useSearchParams } from "next/navigation";

function MyProductsContent() {
  const searchParams = useSearchParams();
  const page = parseInt(searchParams.get("page") || "1", 10);
  const [products, setProducts] = useState<any[]>([]);
  const [pagination, setPagination] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/v1/me/products?page=${page}&limit=12`);
        const data = await res.json();
        if (data.data) {
          setProducts(data.data.products || []);
          setPagination(data.data.pagination || null);
        }
      } catch {}
      setLoading(false);
    }
    load();
  }, [page]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-h2">Produk Saya</h1>
        <Link href="/products/new" className="btn-primary btn-sm">
          <Plus className="h-4 w-4" /> Tambah Produk
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton h-64 rounded-card" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={<Package className="h-12 w-12" strokeWidth={1.5} />}
          title="Belum ada produk"
          description="Mulai sewakan barang Anda ke mahasiswa lain."
          action={{ label: "Tambah Produk", href: "/products/new" }}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((product: any) => (
              <div key={product.id} className="space-y-2">
                <ProductCard product={product} />
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs text-text-tertiary">
                    Status: {product.status}
                  </span>
                  <Link
                    href={`/products/${product.slug}/edit`}
                    className="text-xs font-medium text-brand-600 hover:underline"
                  >
                    Edit Produk
                  </Link>
                </div>
              </div>
            ))}
          </div>
          {pagination && <Pagination currentPage={pagination.page} totalPages={pagination.totalPages} />}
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
