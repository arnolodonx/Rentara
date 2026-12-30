"use client";

import { Suspense, useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  Package,
  Search,
  RotateCcw,
  X,
  Calendar,
  Filter,
  SearchX,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { SkeletonCard } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { StartChatButton } from "@/components/messages/start-chat-button";
import { useToast } from "@/components/ui/toast";
import {
  OWNER_BOOKING_TABS,
  EMPTY_OWNER_BOOKING_TAB_COUNTS,
  type OwnerBookingTabCounts,
  type OwnerBookingTabValue,
  isValidFilterDateRange,
} from "@/lib/booking-filters";
import { formatRupiah, formatDate, formatRelative } from "@/lib/utils";

type Booking = {
  id: string;
  status: string;
  startAt: string;
  endAt: string;
  rentalDays: number;
  grandTotal: number;
  renterNote?: string;
  createdAt: string;
  product: { id: string; title: string; slug: string; images: { url: string }[] };
  renter: { id: string; name: string };
};

function OwnerBookingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const rawStatus = searchParams.get("status") || "ALL";
  const activeTab: OwnerBookingTabValue = OWNER_BOOKING_TABS.some(
    (t) => t.value === rawStatus
  )
    ? (rawStatus as OwnerBookingTabValue)
    : "ALL";
  const appliedQ = searchParams.get("q") || "";
  const appliedStartDate = searchParams.get("startDate") || "";
  const appliedEndDate = searchParams.get("endDate") || "";

  const [searchInput, setSearchInput] = useState(appliedQ);
  const [draftStartDate, setDraftStartDate] = useState(appliedStartDate);
  const [draftEndDate, setDraftEndDate] = useState(appliedEndDate);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [tabCounts, setTabCounts] = useState<OwnerBookingTabCounts>(
    EMPTY_OWNER_BOOKING_TAB_COUNTS
  );
  const [overallTotal, setOverallTotal] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [rejectModal, setRejectModal] = useState<{ open: boolean; bookingId: string | null }>({ open: false, bookingId: null });
  const [rejectReason, setRejectReason] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Sync draft states when URL searchParams reset/change externally
  useEffect(() => {
    setSearchInput(appliedQ);
  }, [appliedQ]);

  useEffect(() => {
    setDraftStartDate(appliedStartDate);
    setDraftEndDate(appliedEndDate);
  }, [appliedStartDate, appliedEndDate]);

  const updateUrlParams = useCallback(
    (updates: Record<string, string>, resetPage = true) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(updates)) {
        const trimmed = val.trim();
        if (trimmed) next.set(key, trimmed);
        else next.delete(key);
      }
      if (resetPage) next.delete("page");
      const query = next.toString();
      router.replace(query ? `/owner-bookings?${query}` : "/owner-bookings", {
        scroll: false,
      });
    },
    [router, searchParams]
  );

  // Real-time debounced search while typing
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === appliedQ) return;
    const timer = window.setTimeout(() => {
      updateUrlParams({ q: trimmed }, true);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput, appliedQ, updateUrlParams]);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        role: "owner",
        page: String(page),
        limit: "10",
      });
      if (activeTab !== "ALL") params.set("status", activeTab);
      if (appliedQ) params.set("q", appliedQ);
      if (appliedStartDate) params.set("startDate", appliedStartDate);
      if (appliedEndDate) params.set("endDate", appliedEndDate);

      const res = await fetch(`/api/v1/bookings?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || "Gagal memuat data pesanan.");
      }
      setBookings(json.data?.bookings || []);
      setTotalPages(json.data?.pagination?.totalPages || 1);
      setTotalCount(json.data?.pagination?.total ?? 0);
      setTabCounts(json.data?.tabCounts || EMPTY_OWNER_BOOKING_TAB_COUNTS);
      setOverallTotal(json.data?.overallTotal ?? 0);
    } catch (err: unknown) {
      toast({
        type: "error",
        title: err instanceof Error ? err.message : "Gagal memuat data pesanan.",
      });
    } finally {
      setLoading(false);
    }
  }, [page, activeTab, appliedQ, appliedStartDate, appliedEndDate, toast]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  function handleApplyDateFilter() {
    if (!isValidFilterDateRange(draftStartDate, draftEndDate)) {
      toast({
        type: "error",
        title: "Rentang tanggal tidak valid",
        description: "Tanggal selesai harus sama atau setelah tanggal mulai.",
      });
      return;
    }
    updateUrlParams(
      {
        startDate: draftStartDate,
        endDate: draftEndDate,
      },
      true
    );
  }

  function handleStatusChange(nextStatus: OwnerBookingTabValue) {
    updateUrlParams(
      { status: nextStatus === "ALL" ? "" : nextStatus },
      true
    );
  }

  function handleResetFilters() {
    setSearchInput("");
    setDraftStartDate("");
    setDraftEndDate("");
    router.replace("/owner-bookings", { scroll: false });
  }

  const hasActiveFilters = Boolean(
    appliedQ || appliedStartDate || appliedEndDate || activeTab !== "ALL"
  );

  async function handleApprove(bookingId: string) {
    setActionLoading(bookingId + "-approve");
    try {
      const res = await fetch(`/api/v1/bookings/${bookingId}/approve`, { method: "POST" });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error?.message || "Gagal menyetujui.");
      }
      toast({ type: "success", title: "Pesanan berhasil disetujui!" });
      fetchBookings();
    } catch (err: any) {
      toast({ type: "error", title: err.message });
    } finally {
      setActionLoading(null);
    }
  }

  async function handleReject() {
    if (!rejectModal.bookingId || !rejectReason.trim()) {
      toast({ type: "error", title: "Alasan penolakan wajib diisi." });
      return;
    }
    setActionLoading(rejectModal.bookingId + "-reject");
    try {
      const res = await fetch(`/api/v1/bookings/${rejectModal.bookingId}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: rejectReason }),
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error?.message || "Gagal menolak.");
      }
      toast({ type: "success", title: "Pesanan berhasil ditolak." });
      setRejectModal({ open: false, bookingId: null });
      setRejectReason("");
      fetchBookings();
    } catch (err: any) {
      toast({ type: "error", title: err.message });
    } finally {
      setActionLoading(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Pesanan Masuk</h1>
        <p className="text-text-secondary mt-1">Kelola permintaan sewa untuk produk Anda.</p>
      </div>

      {/* Search & Filter Pesanan */}
      <div className="card p-4 sm:p-5 space-y-4 rounded-xl">
        {/* Search bar */}
        <div className="relative">
          <Search className="h-4 w-4 text-text-tertiary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari nama produk atau penyewa..."
            aria-label="Cari nama produk atau penyewa"
            className="input-field rounded-xl pl-10 pr-10"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                updateUrlParams({ q: "" }, true);
                searchInputRef.current?.focus();
              }}
              title="Hapus pencarian"
              aria-label="Hapus kata kunci pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-tertiary hover:text-text-primary hover:bg-surface-secondary p-1 rounded-full transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Status & Date Range Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="owner-booking-status" className="label">
              Status Pesanan
            </label>
            <select
              id="owner-booking-status"
              value={activeTab}
              onChange={(e) =>
                handleStatusChange(e.target.value as OwnerBookingTabValue)
              }
              className="input-field rounded-xl"
            >
              {OWNER_BOOKING_TABS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.filterLabel}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="owner-booking-start-date" className="label">
              Tanggal Mulai
            </label>
            <input
              id="owner-booking-start-date"
              type="date"
              value={draftStartDate}
              max={draftEndDate || undefined}
              onChange={(e) => setDraftStartDate(e.target.value)}
              className="input-field rounded-xl"
            />
          </div>

          <div>
            <label htmlFor="owner-booking-end-date" className="label">
              Tanggal Selesai
            </label>
            <input
              id="owner-booking-end-date"
              type="date"
              value={draftEndDate}
              min={draftStartDate || undefined}
              onChange={(e) => setDraftEndDate(e.target.value)}
              className="input-field rounded-xl"
            />
          </div>
        </div>

        {/* Filter Actions & Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border">
          <div className="text-xs text-text-secondary flex items-center gap-1.5">
            {appliedQ || appliedStartDate || appliedEndDate || activeTab !== "ALL" ? (
              <>
                <Calendar className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                <span>
                  Menampilkan <strong className="text-text-primary">{totalCount}</strong> pesanan sesuai filter
                </span>
              </>
            ) : (
              <span>Filter berdasarkan nama, status, atau rentang tanggal sewa.</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleResetFilters}
              disabled={
                !hasActiveFilters &&
                !searchInput &&
                !draftStartDate &&
                !draftEndDate
              }
              className="rounded-xl"
            >
              <RotateCcw className="h-3.5 w-3.5 text-brand-600" />
              Reset Filter
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleApplyDateFilter}
              className="rounded-xl"
            >
              <Filter className="h-3.5 w-3.5" />
              Terapkan Filter
            </Button>
          </div>
        </div>
      </div>

      {/* Category Status Tabs */}
      <div className="flex gap-1 border-b border-border-primary overflow-x-auto">
        {OWNER_BOOKING_TABS.map((tab) => {
          const isActive = activeTab === tab.value;
          const count = tabCounts[tab.value] ?? 0;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => handleStatusChange(tab.value)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                isActive
                  ? "border-brand-600 text-brand-700"
                  : "border-transparent text-text-secondary hover:text-text-primary"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold transition-colors ${
                  isActive
                    ? "bg-brand-600 text-white"
                    : "bg-surface-tertiary text-text-secondary"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>
      ) : bookings.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            icon={<SearchX className="h-12 w-12" strokeWidth={1.5} />}
            title="Pesanan Tidak Ditemukan"
            description="Tidak ada pesanan masuk yang cocok dengan kata kunci, status, atau rentang tanggal yang Anda pilih."
            action={{
              label: "Hapus Semua Filter",
              onClick: handleResetFilters,
              icon: <RotateCcw className="h-4 w-4 shrink-0" />,
            }}
          />
        ) : (
          <EmptyState
            icon={<Clock className="h-12 w-12" strokeWidth={1.5} />}
            title="Belum Ada Pesanan"
            description="Belum ada yang menyewa produk Anda."
            action={{
              label: "Lihat Produk Saya",
              href: "/my-products",
              icon: <Package className="h-4 w-4 shrink-0" />,
            }}
          />
        )
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => (
            <div key={booking.id} className="card p-4">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-lg bg-surface-secondary overflow-hidden shrink-0">
                  {booking.product.images[0] ? (
                    <img src={booking.product.images[0].url} alt={booking.product.title} className="w-full h-full object-cover" />
                  ) : <div className="w-full h-full flex items-center justify-center text-text-tertiary text-xs">No img</div>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-text-primary truncate">{booking.product.title}</p>
                      <p className="text-sm text-text-secondary truncate">Penyewa: <span className="font-medium">{booking.renter.name}</span></p>
                    </div>
                    <StatusBadge type="booking" status={booking.status} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-text-secondary">
                    <span>{formatDate(booking.startAt)} – {formatDate(booking.endAt)}</span>
                    <span>·</span>
                    <span>{booking.rentalDays} hari</span>
                    <span>·</span>
                    <span className="font-semibold text-text-primary">{formatRupiah(booking.grandTotal)}</span>
                  </div>
                  {booking.renterNote && <p className="text-xs text-text-tertiary mt-1 italic">Catatan: {booking.renterNote}</p>}
                  <p className="text-xs text-text-tertiary mt-1">{formatRelative(booking.createdAt)}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 justify-end">
                <StartChatButton
                  recipientId={booking.renter.id}
                  productId={booking.product.id}
                  bookingId={booking.id}
                  label="Chat Penyewa"
                  variant="ghost"
                />
                <Link href={`/bookings/${booking.id}`}>
                  <Button variant="ghost" size="sm"><Eye className="h-4 w-4 mr-1" /> Detail</Button>
                </Link>
                {booking.status === "PENDING_OWNER" && (
                  <>
                    <Button variant="danger" size="sm" onClick={() => { setRejectModal({ open: true, bookingId: booking.id }); setRejectReason(""); }} loading={actionLoading === booking.id + "-reject"}>
                      <XCircle className="h-4 w-4 mr-1" /> Tolak
                    </Button>
                    <Button size="sm" onClick={() => handleApprove(booking.id)} loading={actionLoading === booking.id + "-approve"}>
                      <CheckCircle className="h-4 w-4 mr-1" /> Setujui
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} />}

      <Modal open={rejectModal.open} onClose={() => setRejectModal({ open: false, bookingId: null })} title="Tolak Pesanan">
        <div className="space-y-4">
          <p className="text-text-secondary text-sm">Berikan alasan penolakan untuk membantu penyewa.</p>
          <Textarea label="Alasan Penolakan" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Contoh: Produk sedang dalam perbaikan..." rows={3} showCount />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRejectModal({ open: false, bookingId: null })}>Batal</Button>
            <Button variant="danger" onClick={handleReject} loading={!!actionLoading}>Tolak Pesanan</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function OwnerBookingsPage() {
  return (
    <Suspense fallback={<div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>}>
      <OwnerBookingsContent />
    </Suspense>
  );
}
