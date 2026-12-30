"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle, XCircle, Clock, Eye, Package } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { SkeletonCard } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { StartChatButton } from "@/components/messages/start-chat-button";
import { useToast } from "@/components/ui/toast";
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

const STATUS_TABS = [
  { label: "Semua", value: "ALL" },
  { label: "Menunggu", value: "PENDING_OWNER" },
  { label: "Aktif", value: "CONFIRMED" },
  { label: "Selesai", value: "COMPLETED" },
];

function OwnerBookingsContent() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const page = parseInt(searchParams.get("page") || "1", 10);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [activeTab, setActiveTab] = useState("ALL");

  const [rejectModal, setRejectModal] = useState<{ open: boolean; bookingId: string | null }>({ open: false, bookingId: null });
  const [rejectReason, setRejectReason] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ role: "owner", page: String(page), limit: "10" });
      if (activeTab !== "ALL") params.set("status", activeTab);
      const res = await fetch(`/api/v1/bookings?${params}`);
      const json = await res.json();
      setBookings(json.data?.bookings || []);
      setTotalPages(json.data?.pagination?.totalPages || 1);
    } catch {
      toast({ type: "error", title: "Gagal memuat data pesanan." });
    } finally {
      setLoading(false);
    }
  }, [page, activeTab]);

  useEffect(() => { fetchBookings(); }, [fetchBookings]);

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

      <div className="flex gap-1 border-b border-border-primary">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => { setActiveTab(tab.value); router.push("/owner-bookings"); }}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.value
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>
      ) : bookings.length === 0 ? (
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
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-text-primary truncate">{booking.product.title}</p>
                      <p className="text-sm text-text-secondary">Penyewa: <span className="font-medium">{booking.renter.name}</span></p>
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
