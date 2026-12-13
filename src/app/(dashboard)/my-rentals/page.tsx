"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ShoppingBag, Eye } from "lucide-react";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SkeletonCard } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { StartChatButton } from "@/components/messages/start-chat-button";
import { useToast } from "@/components/ui/toast";
import { formatRupiah, formatDate, formatRelative } from "@/lib/utils";

type Booking = {
  id: string; status: string; startAt: string; endAt: string;
  rentalDays: number; grandTotal: number; createdAt: string;
  product: { id: string; title: string; slug: string; images: { url: string }[] };
  owner: { id: string; name: string };
};

const STATUS_TABS = [
  { label: "Semua", value: "ALL" }, { label: "Menunggu", value: "PENDING_OWNER" },
  { label: "Bayar", value: "AWAITING_PAYMENT" }, { label: "Aktif", value: "ON_RENTAL" },
  { label: "Selesai", value: "COMPLETED" },
];

function MyRentalsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const page = parseInt(searchParams.get("page") || "1", 10);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [activeTab, setActiveTab] = useState("ALL");

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ role: "renter", page: String(page), limit: "10" });
      if (activeTab !== "ALL") params.set("status", activeTab);
      const res = await fetch(`/api/v1/bookings?${params}`);
      const json = await res.json();
      setBookings(json.data?.bookings || []);
      setTotalPages(json.data?.pagination?.totalPages || 1);
    } catch {
      toast({ type: "error", title: "Gagal memuat data sewaan." });
    } finally {
      setLoading(false);
    }
  }, [page, activeTab]);

  useEffect(() => { fetchBookings(); }, [fetchBookings]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Kelola Sewa</h1>
        <p className="text-text-secondary mt-1">Riwayat dan status sewa perlengkapan Anda.</p>
      </div>

      <div className="flex gap-1 border-b border-border-primary overflow-x-auto">
        {STATUS_TABS.map((tab) => (
          <button key={tab.value} onClick={() => { setActiveTab(tab.value); router.push("/my-rentals"); }}
            className={`px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${activeTab === tab.value ? "border-brand-600 text-brand-700" : "border-transparent text-text-secondary hover:text-text-primary"}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>
      ) : bookings.length === 0 ? (
        <EmptyState icon={<ShoppingBag className="h-12 w-12" strokeWidth={1.5} />} title="Belum Ada Sewaan"
          description="Anda belum pernah menyewa perlengkapan."
          action={{ label: "Jelajahi Marketplace", href: "/marketplace" }} />
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => (
            <div key={booking.id} className="card p-4">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-lg bg-surface-secondary overflow-hidden shrink-0">
                  {booking.product.images[0]
                    ? <img src={booking.product.images[0].url} alt={booking.product.title} className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center text-text-tertiary text-xs">No img</div>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-text-primary truncate">{booking.product.title}</p>
                      <p className="text-sm text-text-secondary">Pemilik: <span className="font-medium">{booking.owner.name}</span></p>
                    </div>
                    <StatusBadge type="booking" status={booking.status} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-text-secondary">
                    <span>{formatDate(booking.startAt)} – {formatDate(booking.endAt)}</span>
                    <span>·</span><span>{booking.rentalDays} hari</span>
                    <span>·</span><span className="font-semibold text-text-primary">{formatRupiah(booking.grandTotal)}</span>
                  </div>
                  <p className="text-xs text-text-tertiary mt-1">{formatRelative(booking.createdAt)}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 justify-end">
                <StartChatButton
                  recipientId={booking.owner.id}
                  productId={booking.product.id}
                  bookingId={booking.id}
                  label="Chat Pemilik"
                />
                <Link href={`/bookings/${booking.id}`}>
                  <Button variant="secondary" size="sm"><Eye className="h-4 w-4 mr-1" /> Lihat Detail</Button>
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

export default function MyRentalsPage() {
  return (
    <Suspense fallback={<div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>}>
      <MyRentalsContent />
    </Suspense>
  );
}
