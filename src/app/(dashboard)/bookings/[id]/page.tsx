"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Clock, CreditCard, Package, Truck, RotateCcw, CheckCircle, AlertTriangle, Star,
  ArrowLeft, XCircle, Upload,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { Modal, ConfirmDialog } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { StarRating } from "@/components/ui/star-rating";
import { useToast } from "@/components/ui/toast";
import { SkeletonCard } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/ui/user-avatar";
import { StartChatButton } from "@/components/messages/start-chat-button";
import { BookingStatusTimeline } from "@/components/bookings/status-timeline";
import {
  formatRupiah, formatDate, formatDateTime, formatRelative,
  bookingStatusLabels, depositStatusLabels, paymentStatusLabels,
} from "@/lib/utils";

type BookingDetail = {
  id: string;
  status: string;
  startAt: string;
  endAt: string;
  rentalDays: number;
  pricePerDay: number;
  subtotal: number;
  serviceFee: number;
  grandTotal: number;
  depositAmount: number;
  renterNote?: string;
  ownerNote?: string;
  rejectionReason?: string;
  cancellationNote?: string;
  paymentDeadline?: string;
  approvedAt?: string;
  paidAt?: string;
  cancelledAt?: string;
  rejectedAt?: string;
  expiredAt?: string;
  completedAt?: string;
  createdAt: string;
  product: {
    id: string; title: string; slug: string;
    images: { url: string }[];
    category: { name: string };
  };
  renter: { id: string; name: string; email: string; phone?: string; address?: string | null; avatarUrl?: string };
  owner: { id: string; name: string; email: string; phone?: string; avatarUrl?: string };
  payments: {
    id: string;
    status: string;
    amount: number;
    purpose: string;
    paidAt?: string;
    failedAt?: string;
    refundedAt?: string;
    refundAmount?: number;
    createdAt: string;
    events?: { id: string; eventType: string; createdAt: string }[];
  }[];
  deposit?: { id: string; status: string; amount: number; deductedAmount: number; deductionReason?: string };
  handovers: { id: string; status: string; location?: string; notes?: string; evidenceKeys?: string[]; createdAt: string }[];
  returnInspection?: { id: string; status: string; damageFound: boolean; damageNotes?: string; evidenceKeys?: string[] };
  dispute?: { id: string; status: string; reason: string; description: string; resolutionNote?: string };
  reviews: { id: string; rating: number; comment?: string; author: { id: string; name: string } }[];
};

export default function BookingDetailPage({ params }: { params: { id: string } }) {
  const { data: session } = useSession();
  const router = useRouter();
  const { toast } = useToast();

  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [payModal, setPayModal] = useState(false);
  const [payOutcome, setPayOutcome] = useState<"SUCCESS" | "FAILED">("SUCCESS");
  const [handoverModal, setHandoverModal] = useState(false);
  const [returnModal, setReturnModal] = useState(false);
  const [disputeModal, setDisputeModal] = useState(false);
  const [reviewModal, setReviewModal] = useState(false);
  const [cancelModal, setCancelModal] = useState(false);

  const [handoverLocation, setHandoverLocation] = useState("");
  const [handoverNotes, setHandoverNotes] = useState("");
  const [handoverEvidence, setHandoverEvidence] = useState<string[]>([]);
  const [evidenceUploading, setEvidenceUploading] = useState(false);
  const [returnDamage, setReturnDamage] = useState(false);
  const [returnNotes, setReturnNotes] = useState("");
  const [returnEvidence, setReturnEvidence] = useState<string[]>([]);
  const [disputeReason, setDisputeReason] = useState("");
  const [disputeDesc, setDisputeDesc] = useState("");
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [resolveModal, setResolveModal] = useState(false);
  const [resolveStatus, setResolveStatus] = useState("RESOLVED_COMPROMISE");
  const [resolveNote, setResolveNote] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  async function fetchBooking() {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/bookings/${params.id}`);
      if (!res.ok) { router.push("/my-rentals"); return; }
      const json = await res.json();
      setBooking(json.data);
    } catch {
      toast({ type: "error", title: "Gagal memuat detail booking." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchBooking(); }, [params.id]);

  async function doAction(url: string, body?: object, method = "POST") {
    setActionLoading(true);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || "Terjadi kesalahan.");
      return json;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Terjadi kesalahan.";
      toast({ type: "error", title: message });
      return null;
    } finally {
      setActionLoading(false);
    }
  }

  async function handlePay() {
    const res = await doAction(`/api/v1/bookings/${params.id}/payments`, {
      outcome: payOutcome,
    });
    if (res) {
      if (payOutcome === "FAILED") {
        toast({ type: "error", title: "Simulasi pembayaran gagal dicatat. Booking tetap menunggu pembayaran." });
      } else {
        toast({ type: "success", title: "Simulasi pembayaran berhasil! Booking dikonfirmasi." });
      }
      setPayModal(false);
      fetchBooking();
    }
  }

  async function uploadEvidence(file: File, target: "HANDOVER" | "RETURN") {
    setEvidenceUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("target", target);
      const res = await fetch(`/api/v1/bookings/${params.id}/evidence`, {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || "Gagal mengunggah bukti foto.");
      return json.data.url as string;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengunggah bukti foto.";
      toast({ type: "error", title: msg });
      return null;
    } finally {
      setEvidenceUploading(false);
    }
  }

  async function handleHandover() {
    const res = await doAction(`/api/v1/bookings/${params.id}/handover`, {
      location: handoverLocation,
      notes: handoverNotes,
      evidenceKeys: handoverEvidence,
    });
    if (res) {
      toast({ type: "success", title: "Serah terima dikonfirmasi." });
      setHandoverModal(false);
      setHandoverEvidence([]);
      fetchBooking();
    }
  }

  async function handleReturn() {
    const res = await doAction(`/api/v1/bookings/${params.id}/return`, {
      damageFound: returnDamage,
      damageNotes: returnNotes,
      evidenceKeys: returnEvidence,
    });
    if (res) {
      toast({ type: "success", title: "Pengembalian berhasil dicatat." });
      setReturnModal(false);
      setReturnEvidence([]);
      fetchBooking();
    }
  }

  async function handleDispute() {
    if (!disputeReason.trim() || !disputeDesc.trim()) {
      toast({ type: "error", title: "Alasan dan deskripsi wajib diisi." });
      return;
    }
    const res = await doAction(`/api/v1/bookings/${params.id}/disputes`, { reason: disputeReason, description: disputeDesc });
    if (res) {
      toast({ type: "success", title: "Sengketa berhasil diajukan." });
      setDisputeModal(false);
      fetchBooking();
    }
  }

  async function handleReview() {
    if (reviewRating === 0) { toast({ type: "error", title: "Rating wajib diisi." }); return; }
    const targetId = session?.user?.id === booking?.renter.id ? booking?.owner.id : booking?.renter.id;
    const res = await doAction("/api/v1/reviews", { bookingId: params.id, targetId, rating: reviewRating, comment: reviewComment });
    if (res) {
      toast({ type: "success", title: "Ulasan berhasil dikirim." });
      setReviewModal(false);
      fetchBooking();
    }
  }

  async function handleCancel() {
    const res = await doAction(`/api/v1/bookings/${params.id}/cancel`);
    if (res) {
      toast({ type: "success", title: "Booking berhasil dibatalkan." });
      setCancelModal(false);
      fetchBooking();
    }
  }

  async function handleResolveDispute() {
    if (!booking?.dispute) return;
    if (resolveNote.trim().length < 10) {
      toast({ type: "error", title: "Catatan resolusi minimal 10 karakter." });
      return;
    }
    const res = await doAction(
      `/api/v1/admin/disputes/${booking.dispute.id}`,
      { status: resolveStatus, resolutionNote: resolveNote.trim() },
      "PATCH"
    );
    if (res) {
      toast({ type: "success", title: "Sengketa berhasil diselesaikan." });
      setResolveModal(false);
      fetchBooking();
    }
  }

  if (loading) return <div className="space-y-4">{Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}</div>;
  if (!booking) return <div className="text-center py-16">Booking tidak ditemukan.</div>;

  const isRenter = session?.user?.id === booking.renter.id;
  const isOwner = session?.user?.id === booking.owner.id;
  const isAdmin = session?.user?.role === "ADMIN";
  const hasReviewed = booking.reviews.some((r) => r.author.id === session?.user?.id);

  const rentalPayment = booking.payments.find((p) => p.purpose === "RENTAL");
  const isPaid = rentalPayment?.status === "PAID";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="text-text-secondary hover:text-text-primary">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-text-primary">Detail Booking</h1>
          <p className="text-sm text-text-secondary font-mono">{booking.id.slice(0, 12)}…</p>
        </div>
        <div className="ml-auto">
          <StatusBadge type="booking" status={booking.status} />
        </div>
      </div>

      {/* Booking Timeline */}
      <BookingStatusTimeline
        status={booking.status}
        createdAt={booking.createdAt}
        approvedAt={booking.approvedAt}
        paidAt={booking.paidAt}
        cancelledAt={booking.cancelledAt}
        rejectedAt={booking.rejectedAt}
        expiredAt={booking.expiredAt}
        completedAt={booking.completedAt}
      />

      {/* Product info */}
      <div className="card p-4">
        <div className="flex gap-4">
          <div className="w-20 h-20 rounded-xl bg-surface-secondary overflow-hidden shrink-0">
            {booking.product.images[0] ? (
              <img src={booking.product.images[0].url} alt={booking.product.title} className="w-full h-full object-cover" />
            ) : <div className="w-full h-full flex items-center justify-center text-xs text-text-tertiary">No img</div>}
          </div>
          <div>
            <Link href={`/products/${booking.product.slug}`} className="font-semibold text-text-primary hover:text-brand-700">
              {booking.product.title}
            </Link>
            <p className="text-sm text-text-secondary">{booking.product.category.name}</p>
            <p className="text-sm text-text-secondary mt-1">
              {formatDate(booking.startAt)} – {formatDate(booking.endAt)} ({booking.rentalDays} hari)
            </p>
          </div>
        </div>
      </div>

      {/* Cost breakdown */}
      <div className="card p-4 space-y-2">
        <h2 className="font-semibold text-text-primary">Rincian Biaya</h2>
        <div className="space-y-1 text-sm">
          <div className="flex justify-between text-text-secondary">
            <span>{formatRupiah(booking.pricePerDay)} × {booking.rentalDays} hari</span>
            <span>{formatRupiah(booking.subtotal)}</span>
          </div>
          <div className="flex justify-between text-text-secondary">
            <span>Biaya layanan</span>
            <span>{formatRupiah(booking.serviceFee)}</span>
          </div>
          {booking.depositAmount > 0 && (
            <div className="flex justify-between text-text-secondary">
              <span>Deposit (ditahan)</span>
              <span>{formatRupiah(booking.depositAmount)}</span>
            </div>
          )}
          <div className="flex justify-between font-semibold text-text-primary border-t border-border-primary pt-2 mt-2">
            <span>Total</span>
            <span>{formatRupiah(booking.grandTotal)}</span>
          </div>
        </div>
        {booking.deposit && (
          <div className="mt-2 p-2.5 bg-surface-secondary rounded-lg text-xs text-text-secondary space-y-1">
            <div>
              Status deposit:{" "}
              <span className="font-medium">
                {depositStatusLabels[booking.deposit.status as keyof typeof depositStatusLabels] || booking.deposit.status}
              </span>
              {booking.deposit.deductedAmount > 0 && (
                <span className="ml-2 text-status-danger-text font-medium">
                  (Dipotong {formatRupiah(booking.deposit.deductedAmount)})
                </span>
              )}
            </div>
            {booking.deposit.deductionReason && (
              <p className="text-text-tertiary">Catatan: {booking.deposit.deductionReason}</p>
            )}
          </div>
        )}
      </div>

      {/* Simulated Payment History */}
      {booking.payments && booking.payments.length > 0 && (
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-text-primary flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-text-tertiary" />
              Riwayat Simulasi Pembayaran
            </h2>
            <span className="text-xs text-text-tertiary">Catatan simulasi</span>
          </div>
          <div className="space-y-2.5">
            {booking.payments.map((p) => (
              <div key={p.id} className="p-3 rounded-lg border border-border-primary bg-surface-secondary/40 space-y-2">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium text-text-primary">{formatRupiah(p.amount)}</span>
                  <StatusBadge
                    status={p.status}
                    label={paymentStatusLabels[p.status as keyof typeof paymentStatusLabels] || p.status}
                  />
                </div>
                <div className="text-xs text-text-tertiary flex flex-wrap gap-x-4 gap-y-1">
                  <span>Dibuat: {formatDateTime(p.createdAt)}</span>
                  {p.paidAt && <span>Lunas: {formatDateTime(p.paidAt)}</span>}
                  {p.failedAt && <span>Gagal: {formatDateTime(p.failedAt)}</span>}
                  {p.refundedAt && (
                    <span>
                      Refund: {formatRupiah(p.refundAmount ?? p.amount)} ({formatDateTime(p.refundedAt)})
                    </span>
                  )}
                </div>
                {p.events && p.events.length > 0 && (
                  <div className="pt-1.5 border-t border-border-primary flex flex-wrap gap-1.5">
                    {p.events.map((ev) => (
                      <span
                        key={ev.id}
                        className="inline-flex items-center px-2 py-0.5 rounded bg-surface-tertiary text-[11px] font-mono text-text-secondary"
                      >
                        {ev.eventType}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Parties */}
      <div className="card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold text-text-primary">Pihak Terlibat</h2>
          {(session?.user?.id === booking.renter.id || session?.user?.id === booking.owner.id) && (
            <StartChatButton
              recipientId={
                session?.user?.id === booking.renter.id
                  ? booking.owner.id
                  : booking.renter.id
              }
              productId={booking.product.id}
              bookingId={booking.id}
              label={
                session?.user?.id === booking.renter.id
                  ? "Chat Pemilik"
                  : "Chat Penyewa"
              }
            />
          )}
        </div>
        <div className="flex gap-6 flex-wrap">
          <div className="flex items-center gap-3">
            <UserAvatar src={booking.renter.avatarUrl} name={booking.renter.name} size="md" />
            <div>
              <p className="text-xs text-text-tertiary uppercase tracking-wide">Penyewa</p>
              <p className="font-medium text-text-primary">{booking.renter.name}</p>
              <p className="text-sm text-text-secondary">{booking.renter.email}</p>
              {booking.renter.address && (
                <p className="text-xs text-text-secondary mt-0.5">Alamat: {booking.renter.address}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <UserAvatar src={booking.owner.avatarUrl} name={booking.owner.name} size="md" />
            <div>
              <p className="text-xs text-text-tertiary uppercase tracking-wide">Pemilik</p>
              <p className="font-medium text-text-primary">{booking.owner.name}</p>
              <p className="text-sm text-text-secondary">{booking.owner.email}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Timeline / Notes */}
      {(booking.renterNote || booking.rejectionReason || booking.cancellationNote) && (
        <div className="card p-4 space-y-2">
          <h2 className="font-semibold text-text-primary">Catatan</h2>
          {booking.renterNote && <p className="text-sm text-text-secondary">Catatan penyewa: {booking.renterNote}</p>}
          {booking.rejectionReason && <p className="text-sm text-status-danger-text">Alasan penolakan: {booking.rejectionReason}</p>}
          {booking.cancellationNote && <p className="text-sm text-text-secondary">Catatan pembatalan: {booking.cancellationNote}</p>}
        </div>
      )}

      {/* Payment deadline */}
      {booking.status === "AWAITING_PAYMENT" && booking.paymentDeadline && (
        <div className="card p-4 bg-yellow-50 border-yellow-200">
          <p className="text-sm font-medium text-yellow-800">
            Batas pembayaran: {formatDateTime(booking.paymentDeadline)}
          </p>
        </div>
      )}

      {/* Handover info */}
      {booking.handovers.length > 0 && (
        <div className="card p-4 space-y-2">
          <h2 className="font-semibold text-text-primary">Serah Terima</h2>
          {booking.handovers.map((h) => (
            <div key={h.id} className="text-sm space-y-1">
              <p className="text-text-secondary">Status: <span className="font-medium">{h.status}</span></p>
              {h.location && <p className="text-text-secondary">Lokasi: {h.location}</p>}
              {h.notes && <p className="text-text-secondary">Catatan: {h.notes}</p>}
              {h.evidenceKeys && h.evidenceKeys.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {h.evidenceKeys.map((url, idx) => (
                    <a key={`${h.id}-${idx}`} href={url} target="_blank" rel="noopener noreferrer">
                      <img src={url} alt={`Bukti serah terima ${idx + 1}`} className="w-16 h-16 object-cover rounded-lg border border-border-primary hover:opacity-90" />
                    </a>
                  ))}
                </div>
              )}
              <p className="text-text-tertiary text-xs">{formatDateTime(h.createdAt)}</p>
            </div>
          ))}
        </div>
      )}

      {/* Return inspection */}
      {booking.returnInspection && (
        <div className="card p-4 space-y-2">
          <h2 className="font-semibold text-text-primary">Inspeksi Pengembalian</h2>
          <p className="text-sm text-text-secondary">
            Kerusakan: <span className={booking.returnInspection.damageFound ? "text-status-danger-text font-medium" : "text-status-success-text font-medium"}>
              {booking.returnInspection.damageFound ? "Ya" : "Tidak"}
            </span>
          </p>
          {booking.returnInspection.damageNotes && <p className="text-sm text-text-secondary">{booking.returnInspection.damageNotes}</p>}
          {booking.returnInspection.evidenceKeys && booking.returnInspection.evidenceKeys.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {booking.returnInspection.evidenceKeys.map((url, idx) => (
                <a key={`ret-${idx}`} href={url} target="_blank" rel="noopener noreferrer">
                  <img src={url} alt={`Bukti pengembalian ${idx + 1}`} className="w-16 h-16 object-cover rounded-lg border border-border-primary hover:opacity-90" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Dispute */}
      {booking.dispute && (
        <div className="card p-4 space-y-2 border-status-danger-border">
          <h2 className="font-semibold text-status-danger-text">Sengketa</h2>
          <p className="text-sm"><span className="text-text-secondary">Alasan:</span> {booking.dispute.reason}</p>
          <p className="text-sm text-text-secondary">{booking.dispute.description}</p>
          {booking.dispute.resolutionNote && (
            <p className="text-sm text-text-primary"><span className="text-text-secondary">Resolusi Admin:</span> {booking.dispute.resolutionNote}</p>
          )}
          <StatusBadge type="dispute" status={booking.dispute.status} />
        </div>
      )}

      {/* Reviews */}
      {booking.reviews.length > 0 && (
        <div className="card p-4 space-y-3">
          <h2 className="font-semibold text-text-primary">Ulasan</h2>
          {booking.reviews.map((r) => (
            <div key={r.id} className="flex gap-3">
              <div className="flex-1">
                <p className="font-medium text-sm">{r.author.name}</p>
                <StarRating rating={r.rating} />
                {r.comment && <p className="text-sm text-text-secondary mt-1">{r.comment}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="card p-4 space-y-3">
        <h2 className="font-semibold text-text-primary">Aksi</h2>
        <div className="flex flex-wrap gap-2">
          {/* Pay */}
          {isRenter && booking.status === "AWAITING_PAYMENT" && (
            <Button onClick={() => setPayModal(true)}>
              <CreditCard className="h-4 w-4 mr-2" /> Bayar Sekarang
            </Button>
          )}

          {/* Cancel */}
          {(isRenter || isOwner) && ["PENDING_OWNER", "AWAITING_PAYMENT", "CONFIRMED"].includes(booking.status) && (
            <Button variant="danger" onClick={() => setCancelModal(true)}>
              <XCircle className="h-4 w-4 mr-2" /> Batalkan
            </Button>
          )}

          {/* Handover (owner confirms) */}
          {isOwner && booking.status === "CONFIRMED" && (
            <Button onClick={() => setHandoverModal(true)}>
              <Truck className="h-4 w-4 mr-2" /> Konfirmasi Serah Terima
            </Button>
          )}

          {/* Renter confirms handover */}
          {isRenter && booking.status === "READY_FOR_HANDOVER" && (
            <Button onClick={() => setHandoverModal(true)}>
              <Package className="h-4 w-4 mr-2" /> Konfirmasi Terima Barang
            </Button>
          )}

          {/* Return (renter) */}
          {isRenter && booking.status === "ON_RENTAL" && (
            <Button variant="secondary" onClick={() => setReturnModal(true)}>
              <RotateCcw className="h-4 w-4 mr-2" /> Kembalikan Barang
            </Button>
          )}

          {/* Return inspection (owner) */}
          {isOwner && booking.status === "RETURN_PENDING" && (
            <Button onClick={() => setReturnModal(true)}>
              <CheckCircle className="h-4 w-4 mr-2" /> Inspeksi Pengembalian
            </Button>
          )}

          {/* Dispute */}
          {(isRenter || isOwner) && ["ON_RENTAL", "RETURN_PENDING"].includes(booking.status) && !booking.dispute && (
            <Button variant="danger" onClick={() => setDisputeModal(true)}>
              <AlertTriangle className="h-4 w-4 mr-2" /> Ajukan Sengketa
            </Button>
          )}

          {/* Review */}
          {booking.status === "COMPLETED" && !hasReviewed && (isRenter || isOwner) && (
            <Button variant="secondary" onClick={() => setReviewModal(true)}>
              <Star className="h-4 w-4 mr-2" /> Beri Ulasan
            </Button>
          )}

          {/* Admin Resolve Dispute */}
          {isAdmin && booking.dispute && ["OPEN", "UNDER_REVIEW"].includes(booking.dispute.status) && (
            <Button onClick={() => setResolveModal(true)}>
              <CheckCircle className="h-4 w-4 mr-2" /> Selesaikan Sengketa
            </Button>
          )}
        </div>
      </div>

      {/* PAY MODAL */}
      <Modal open={payModal} onClose={() => setPayModal(false)} title="Konfirmasi Pembayaran">
        <div className="space-y-4">
          <div className="bg-surface-secondary rounded-xl p-4 space-y-1">
            <div className="flex justify-between text-sm"><span className="text-text-secondary">Subtotal</span><span>{formatRupiah(booking.subtotal)}</span></div>
            <div className="flex justify-between text-sm"><span className="text-text-secondary">Biaya layanan</span><span>{formatRupiah(booking.serviceFee)}</span></div>
            <div className="flex justify-between font-bold pt-2 border-t border-border-primary"><span>Total</span><span>{formatRupiah(booking.grandTotal)}</span></div>
          </div>
          <Select
            label="Skenario Simulasi Pembayaran"
            value={payOutcome}
            onChange={(e) => setPayOutcome(e.target.value as "SUCCESS" | "FAILED")}
            options={[
              { value: "SUCCESS", label: "Simulasi Berhasil (Pembayaran Lunas)" },
              { value: "FAILED", label: "Simulasi Gagal (Coba Ulang Pembayaran)" },
            ]}
          />
          <p className="text-xs text-text-tertiary">Ini adalah simulasi pembayaran. Tidak ada uang nyata yang ditransfer atau ditahan.</p>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setPayModal(false)}>Batal</Button>
            <Button
              variant={payOutcome === "FAILED" ? "danger" : "primary"}
              onClick={handlePay}
              loading={actionLoading}
            >
              {payOutcome === "FAILED" ? "Simulasikan Gagal" : "Konfirmasi Bayar"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* HANDOVER MODAL */}
      <Modal open={handoverModal} onClose={() => setHandoverModal(false)} title="Konfirmasi Serah Terima">
        <div className="space-y-4">
          <div>
            <label className="label">Lokasi Serah Terima (opsional)</label>
            <input className="input-field mt-1" value={handoverLocation} onChange={(e) => setHandoverLocation(e.target.value)} placeholder="Contoh: Gedung A Lantai 2" />
          </div>
          <Textarea label="Catatan (opsional)" value={handoverNotes} onChange={(e) => setHandoverNotes(e.target.value)} rows={2} />
          <div className="space-y-2">
            <label className="label">Bukti Foto Serah Terima (opsional, maks 5MB)</label>
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-border-primary bg-surface-secondary hover:bg-surface-tertiary text-xs font-medium cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              {evidenceUploading ? "Mengunggah..." : "Pilih Foto Bukti"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={evidenceUploading}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  const url = await uploadEvidence(f, "HANDOVER");
                  if (url) setHandoverEvidence((prev) => [...prev, url]);
                }}
              />
            </label>
            {handoverEvidence.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {handoverEvidence.map((url) => (
                  <img key={url} src={url} alt="Bukti serah terima" className="w-14 h-14 object-cover rounded-lg border border-border-primary" />
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setHandoverModal(false)}>Batal</Button>
            <Button onClick={handleHandover} loading={actionLoading}>Konfirmasi</Button>
          </div>
        </div>
      </Modal>

      {/* RETURN MODAL */}
      <Modal open={returnModal} onClose={() => setReturnModal(false)} title={isOwner ? "Inspeksi Pengembalian" : "Kembalikan Barang"}>
        <div className="space-y-4">
          {isOwner && (
            <div className="space-y-2">
              <label className="label">Ada kerusakan?</label>
              <div className="flex gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={!returnDamage} onChange={() => setReturnDamage(false)} /> Tidak ada kerusakan
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" checked={returnDamage} onChange={() => setReturnDamage(true)} /> Ada kerusakan
                </label>
              </div>
              {returnDamage && (
                <Textarea label="Detail Kerusakan" value={returnNotes} onChange={(e) => setReturnNotes(e.target.value)} rows={3} />
              )}
            </div>
          )}
          {!isOwner && <p className="text-sm text-text-secondary">Konfirmasi bahwa Anda telah mengembalikan barang kepada pemilik.</p>}
          <div className="space-y-2">
            <label className="label">Bukti Foto Kondisi Pengembalian (opsional, maks 5MB)</label>
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-border-primary bg-surface-secondary hover:bg-surface-tertiary text-xs font-medium cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              {evidenceUploading ? "Mengunggah..." : "Pilih Foto Pengembalian"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={evidenceUploading}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  const url = await uploadEvidence(f, "RETURN");
                  if (url) setReturnEvidence((prev) => [...prev, url]);
                }}
              />
            </label>
            {returnEvidence.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {returnEvidence.map((url) => (
                  <img key={url} src={url} alt="Bukti pengembalian" className="w-14 h-14 object-cover rounded-lg border border-border-primary" />
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setReturnModal(false)}>Batal</Button>
            <Button onClick={handleReturn} loading={actionLoading}>Konfirmasi</Button>
          </div>
        </div>
      </Modal>

      {/* DISPUTE MODAL */}
      <Modal open={disputeModal} onClose={() => setDisputeModal(false)} title="Ajukan Sengketa">
        <div className="space-y-4">
          <div>
            <label className="label">Alasan Singkat</label>
            <input className="input-field mt-1" value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} placeholder="Contoh: Barang rusak saat diterima" />
          </div>
          <Textarea label="Deskripsi Lengkap" value={disputeDesc} onChange={(e) => setDisputeDesc(e.target.value)} rows={4} />
          <p className="text-xs text-text-tertiary">Admin akan meninjau sengketa Anda dalam 1-3 hari kerja.</p>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setDisputeModal(false)}>Batal</Button>
            <Button variant="danger" onClick={handleDispute} loading={actionLoading}>Ajukan Sengketa</Button>
          </div>
        </div>
      </Modal>

      {/* REVIEW MODAL */}
      <Modal open={reviewModal} onClose={() => setReviewModal(false)} title="Beri Ulasan">
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">
            Ulasan untuk: <strong>{isRenter ? booking.owner.name : booking.renter.name}</strong>
          </p>
          <div>
            <label className="label mb-2">Rating</label>
            <StarRating rating={reviewRating} interactive onChange={setReviewRating} />
          </div>
          <Textarea label="Komentar (opsional)" value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} rows={3} />
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setReviewModal(false)}>Batal</Button>
            <Button onClick={handleReview} loading={actionLoading}>Kirim Ulasan</Button>
          </div>
        </div>
      </Modal>

      {/* ADMIN RESOLVE DISPUTE MODAL */}
      <Modal open={resolveModal} onClose={() => setResolveModal(false)} title="Selesaikan Sengketa">
        <div className="space-y-4">
          <Select
            label="Keputusan"
            value={resolveStatus}
            onChange={(e) => setResolveStatus(e.target.value)}
            options={[
              { value: "RESOLVED_FAVOR_RENTER", label: "Memihak Penyewa (Lepas Deposit)" },
              { value: "RESOLVED_FAVOR_OWNER", label: "Memihak Pemilik (Potong Deposit)" },
              { value: "RESOLVED_COMPROMISE", label: "Kompromi" },
              { value: "CLOSED", label: "Tutup Sengketa" },
            ]}
          />
          <Textarea
            label="Catatan Resolusi"
            value={resolveNote}
            onChange={(e) => setResolveNote(e.target.value)}
            rows={4}
            placeholder="Jelaskan dasar keputusan penyelesaian sengketa..."
          />
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setResolveModal(false)}>Batal</Button>
            <Button onClick={handleResolveDispute} loading={actionLoading}>Simpan Keputusan</Button>
          </div>
        </div>
      </Modal>

      {/* CANCEL CONFIRM */}
      <ConfirmDialog
        open={cancelModal}
        onClose={() => setCancelModal(false)}
        onConfirm={handleCancel}
        title="Batalkan Booking?"
        description="Apakah Anda yakin ingin membatalkan booking ini?"
        confirmText="Ya, Batalkan"
        variant="danger"
        loading={actionLoading}
      />
    </div>
  );
}
