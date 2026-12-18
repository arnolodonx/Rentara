"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CreditCard, ShieldCheck, RotateCcw, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SkeletonCard } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import {
  formatRupiah,
  formatDateTime,
  paymentStatusLabels,
  depositStatusLabels,
} from "@/lib/utils";

type AdminPayment = {
  id: string;
  bookingId: string;
  purpose: string;
  status: string;
  amount: number;
  idempotencyKey: string;
  paidAt?: string | null;
  failedAt?: string | null;
  refundedAt?: string | null;
  refundAmount?: number | null;
  createdAt: string;
  booking: {
    id: string;
    bookingCode: string;
    status: string;
    product: { id: string; title: string };
    renter: { id: string; name: string; email: string };
    owner: { id: string; name: string; email: string };
  };
  events: { id: string; eventType: string; createdAt: string }[];
};

type AdminDeposit = {
  id: string;
  bookingId: string;
  status: string;
  amount: number;
  deductedAmount: number;
  deductionReason?: string | null;
  releasedAt?: string | null;
  updatedAt: string;
  booking: {
    id: string;
    bookingCode: string;
    status: string;
    product: { id: string; title: string };
    renter: { id: string; name: string };
    owner: { id: string; name: string };
  };
};

type PaymentSummary = {
  simulatedPaidTotal: number;
  simulatedPaidCount: number;
  simulatedRefundTotal: number;
  simulatedRefundCount: number;
  simulatedHeldDepositTotal: number;
  simulatedHeldDepositCount: number;
};

function AdminPaymentsContent() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const page = parseInt(searchParams.get("page") || "1", 10);

  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [deposits, setDeposits] = useState<AdminDeposit[]>([]);
  const [summary, setSummary] = useState<PaymentSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedDeposit, setSelectedDeposit] = useState<AdminDeposit | null>(null);
  const [depositAction, setDepositAction] = useState<"RELEASE" | "DEDUCT">("RELEASE");
  const [deductedAmount, setDeductedAmount] = useState("");
  const [reason, setReason] = useState("");
  const [savingDeposit, setSavingDeposit] = useState(false);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      const res = await fetch(`/api/v1/admin/payments?${params}`);
      const json = await res.json();
      setPayments(json.data?.payments || []);
      setDeposits(json.data?.deposits || []);
      setSummary(json.data?.summary || null);
      setTotalPages(json.data?.pagination?.totalPages || 1);
    } catch {
      toast({ type: "error", title: "Gagal memuat monitoring pembayaran." });
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, toast]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  function openDepositModal(deposit: AdminDeposit) {
    setSelectedDeposit(deposit);
    setDepositAction("RELEASE");
    setDeductedAmount("");
    setReason("");
  }

  async function handleDepositSettlement() {
    if (!selectedDeposit) return;
    const numericDeduct = depositAction === "DEDUCT" ? parseInt(deductedAmount || "0", 10) : 0;
    if (depositAction === "DEDUCT" && (numericDeduct <= 0 || reason.trim().length < 5)) {
      toast({ type: "error", title: "Isi nominal potongan > 0 dan alasan minimal 5 karakter." });
      return;
    }

    setSavingDeposit(true);
    try {
      const res = await fetch(`/api/v1/admin/deposits/${selectedDeposit.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: depositAction,
          deductedAmount: numericDeduct,
          reason: reason.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || "Gagal memperbarui simulasi deposit.");
      toast({ type: "success", title: "Simulasi settlement deposit berhasil dicatat." });
      setSelectedDeposit(null);
      fetchPayments();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memperbarui simulasi deposit.";
      toast({ type: "error", title: msg });
    } finally {
      setSavingDeposit(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Monitoring Simulasi Pembayaran & Deposit</h1>
        <p className="text-text-secondary mt-1">
          Catatan buku besar simulasi platform. Tidak ada uang nyata yang ditransfer, ditahan, atau dicairkan.
        </p>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card p-4">
            <div className="flex items-center gap-2 text-brand-600 mb-1">
              <CreditCard className="h-4 w-4" />
              <span className="text-xs font-medium uppercase tracking-wide">Simulasi Lunas</span>
            </div>
            <p className="text-xl font-bold text-text-primary">{formatRupiah(summary.simulatedPaidTotal)}</p>
            <p className="text-xs text-text-tertiary">{summary.simulatedPaidCount} catatan simulasi</p>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2 text-status-warning-text mb-1">
              <Wallet className="h-4 w-4" />
              <span className="text-xs font-medium uppercase tracking-wide">Deposit Simulasi Ditahan</span>
            </div>
            <p className="text-xl font-bold text-text-primary">{formatRupiah(summary.simulatedHeldDepositTotal)}</p>
            <p className="text-xs text-text-tertiary">{summary.simulatedHeldDepositCount} catatan aktif/sengketa</p>
          </div>
          <div className="card p-4">
            <div className="flex items-center gap-2 text-status-info-text mb-1">
              <RotateCcw className="h-4 w-4" />
              <span className="text-xs font-medium uppercase tracking-wide">Simulasi Refund</span>
            </div>
            <p className="text-xl font-bold text-text-primary">{formatRupiah(summary.simulatedRefundTotal)}</p>
            <p className="text-xs text-text-tertiary">{summary.simulatedRefundCount} pembatalan/refund</p>
          </div>
        </div>
      )}

      {/* Payment Status Filter */}
      <div className="flex gap-1 border-b border-border-primary overflow-x-auto">
        {[
          { label: "Semua", value: "ALL" },
          { label: "Lunas", value: "PAID" },
          { label: "Gagal", value: "FAILED" },
          { label: "Dikembalikan", value: "REFUNDED" },
          { label: "Menunggu", value: "PENDING" },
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
      ) : payments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Belum ada catatan simulasi pembayaran"
          description="Tidak ada transaksi simulasi pada filter ini."
        />
      ) : (
        <div className="space-y-3">
          {payments.map((p) => (
            <div key={p.id} className="card p-4 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link href={`/bookings/${p.bookingId}`} className="font-semibold text-text-primary hover:underline">
                      {p.booking.product.title}
                    </Link>
                    <span className="text-xs font-mono text-text-tertiary">{p.booking.bookingCode}</span>
                  </div>
                  <p className="text-sm text-text-secondary">
                    Penyewa: {p.booking.renter.name} → Pemilik: {p.booking.owner.name}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-semibold text-text-primary">{formatRupiah(p.amount)}</span>
                  <StatusBadge
                    status={p.status}
                    label={paymentStatusLabels[p.status as keyof typeof paymentStatusLabels] || p.status}
                  />
                </div>
              </div>
              <div className="text-xs text-text-tertiary flex flex-wrap gap-x-4 gap-y-1">
                <span>Dibuat: {formatDateTime(p.createdAt)}</span>
                {p.paidAt && <span>Lunas: {formatDateTime(p.paidAt)}</span>}
                {p.failedAt && <span>Gagal: {formatDateTime(p.failedAt)}</span>}
                {p.refundedAt && (
                  <span>Refund: {formatRupiah(p.refundAmount ?? p.amount)} ({formatDateTime(p.refundedAt)})</span>
                )}
              </div>
              {p.events.length > 0 && (
                <div className="pt-2 border-t border-border-primary flex flex-wrap gap-1.5">
                  {p.events.map((ev) => (
                    <span key={ev.id} className="px-2 py-0.5 rounded bg-surface-secondary text-[11px] font-mono text-text-secondary">
                      {ev.eventType}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && <Pagination totalPages={totalPages} currentPage={page} />}

      {/* Simulated Deposits Section */}
      <div className="space-y-3 pt-4 border-t border-border-primary">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-brand-600" />
          <h2 className="text-lg font-semibold text-text-primary">Daftar Catatan Deposit Simulasi</h2>
        </div>
        {deposits.length === 0 ? (
          <p className="text-sm text-text-secondary">Belum ada catatan deposit simulasi.</p>
        ) : (
          <div className="space-y-3">
            {deposits.map((dep) => {
              const canManage = ["HELD", "RELEASE_PENDING", "DISPUTED"].includes(dep.status);
              return (
                <div key={dep.id} className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link href={`/bookings/${dep.bookingId}`} className="font-medium text-text-primary hover:underline">
                        {dep.booking.product.title}
                      </Link>
                      <StatusBadge
                        status={dep.status}
                        label={depositStatusLabels[dep.status as keyof typeof depositStatusLabels] || dep.status}
                      />
                    </div>
                    <p className="text-xs text-text-secondary">
                      Penyewa: {dep.booking.renter.name} · Nominal: {formatRupiah(dep.amount)}
                      {dep.deductedAmount > 0 ? ` · Dipotong: ${formatRupiah(dep.deductedAmount)}` : ""}
                    </p>
                    {dep.deductionReason && (
                      <p className="text-xs text-text-tertiary">Alasan/Catatan: {dep.deductionReason}</p>
                    )}
                  </div>
                  {canManage && (
                    <Button size="sm" variant="secondary" onClick={() => openDepositModal(dep)}>
                      Kelola Simulasi Deposit
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selectedDeposit)}
        onClose={() => setSelectedDeposit(null)}
        title="Simulasi Settlement Deposit"
      >
        {selectedDeposit && (
          <div className="space-y-4">
            <div className="bg-surface-secondary rounded-lg p-3 text-sm space-y-1">
              <p className="font-medium text-text-primary">{selectedDeposit.booking.product.title}</p>
              <p className="text-text-secondary">
                Deposit tercatat: <span className="font-semibold">{formatRupiah(selectedDeposit.amount)}</span>
              </p>
            </div>
            <Select
              label="Tindakan Simulasi"
              value={depositAction}
              onChange={(e) => setDepositAction(e.target.value as "RELEASE" | "DEDUCT")}
              options={[
                { value: "RELEASE", label: "Lepas Penuh ke Penyewa (Simulasi)" },
                { value: "DEDUCT", label: "Potong Sebagian/Penuh untuk Kerusakan (Simulasi)" },
              ]}
            />
            {depositAction === "DEDUCT" && (
              <div>
                <label className="label">Nominal Pemotongan (Rp)</label>
                <input
                  type="number"
                  min={1}
                  max={selectedDeposit.amount}
                  value={deductedAmount}
                  onChange={(e) => setDeductedAmount(e.target.value)}
                  className="input-field mt-1"
                  placeholder={`Maks ${selectedDeposit.amount}`}
                />
              </div>
            )}
            <Textarea
              label={depositAction === "DEDUCT" ? "Alasan Pemotongan (wajib, min 5 karakter)" : "Catatan (opsional)"}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="Jelaskan dasar keputusan simulasi deposit..."
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setSelectedDeposit(null)}>Batal</Button>
              <Button onClick={handleDepositSettlement} loading={savingDeposit}>Simpan Settlement</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function AdminPaymentsPage() {
  return (
    <Suspense fallback={<SkeletonCard />}>
      <AdminPaymentsContent />
    </Suspense>
  );
}
