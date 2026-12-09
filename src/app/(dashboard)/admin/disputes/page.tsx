"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { SkeletonCard } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { formatRelative } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";

type Dispute = {
  id: string; status: string; reason: string; createdAt: string;
  booking: {
    id: string;
    product: { title: string };
    renter: { name: string };
    owner: { name: string };
  };
  openedBy: { name: string };
};

function AdminDisputesContent() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const page = parseInt(searchParams.get("page") || "1", 10);

  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState("OPEN");

  const fetchDisputes = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      const res = await fetch(`/api/v1/admin/disputes?${params}`);
      const json = await res.json();
      setDisputes(json.data?.disputes || []);
      setTotalPages(json.data?.pagination?.totalPages || 1);
    } catch {
      toast({ type: "error", title: "Gagal memuat data sengketa." });
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, toast]);

  useEffect(() => { fetchDisputes(); }, [fetchDisputes]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Manajemen Sengketa</h1>
        <p className="text-text-secondary mt-1">Tinjau dan selesaikan sengketa antar pengguna.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border-primary overflow-x-auto">
        {[
          { label: "Terbuka", value: "OPEN" },
          { label: "Ditinjau", value: "UNDER_REVIEW" },
          { label: "Selesai", value: "ALL" },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatusFilter(tab.value)}
            className={`px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${statusFilter === tab.value ? "border-brand-600 text-brand-700" : "border-transparent text-text-secondary hover:text-text-primary"}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>
      ) : disputes.length === 0 ? (
        <EmptyState icon={<AlertTriangle className="h-12 w-12" strokeWidth={1.5} />} title="Tidak Ada Sengketa" description="Tidak ada sengketa aktif saat ini." />
      ) : (
        <div className="space-y-3">
          {disputes.map((d) => (
            <div key={d.id} className="card p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <StatusBadge type="dispute" status={d.status} />
                    <p className="font-semibold text-text-primary truncate">{d.booking.product.title}</p>
                  </div>
                  <p className="text-sm text-text-secondary">Alasan: {d.reason}</p>
                  <p className="text-sm text-text-secondary">
                    Penyewa: {d.booking.renter.name} · Pemilik: {d.booking.owner.name}
                  </p>
                  <p className="text-xs text-text-tertiary">Dibuka oleh {d.openedBy.name} · {formatRelative(d.createdAt)}</p>
                </div>
                <Link href={`/bookings/${d.booking.id}`}>
                  <Button size="sm" variant="secondary">Tinjau</Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} />}
    </div>
  );
}

export default function AdminDisputesPage() {
  return (
    <Suspense fallback={<div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>}>
      <AdminDisputesContent />
    </Suspense>
  );
}
