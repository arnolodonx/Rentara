"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Wallet,
  Calendar,
  TrendingUp,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Receipt,
  ExternalLink,
  Download,
} from "lucide-react";
import { formatDateShort, formatRupiah } from "@/lib/utils";
import { buildCsvContent, downloadCsvFile } from "@/lib/csv";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonTable } from "@/components/ui/skeleton";
import { EarningsChart } from "./earnings-chart";
import type { EarningsPeriod, OwnerEarningsResult } from "@/services/earnings.service";

export function EarningsSection({ pageTitle = false }: { pageTitle?: boolean } = {}) {
  const [period, setPeriod] = useState<EarningsPeriod>("daily");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<OwnerEarningsResult | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchEarnings = useCallback(async (targetPeriod: EarningsPeriod, targetPage: number) => {
    setRefreshing(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({
        period: targetPeriod,
        page: String(targetPage),
        limit: "8",
      });
      const res = await fetch(`/api/v1/me/earnings?${params}`);
      const json = await res.json();
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || "Gagal memuat data pendapatan.");
      }
      setData(json.data);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memuat data pendapatan.");
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchEarnings(period, page);
  }, [fetchEarnings, period, page]);

  if (initialLoading) {
    return (
      <section className="space-y-4">
        <div className="skeleton h-7 w-52" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-24 rounded-card" />
          ))}
        </div>
        <div className="skeleton h-72 rounded-card" />
        <div className="card p-6">
          <SkeletonTable rows={4} />
        </div>
      </section>
    );
  }

  const summary = data?.summary ?? {
    totalEarnings: 0,
    monthEarnings: 0,
    weekEarnings: 0,
    completedOrders: 0,
  };

  const earningsCards = [
    {
      label: "Total Pendapatan",
      value: formatRupiah(summary.totalEarnings),
      sub: "Seluruh transaksi selesai",
      icon: Wallet,
      highlight: true,
    },
    {
      label: "Pendapatan Bulan Ini",
      value: formatRupiah(summary.monthEarnings),
      sub: "Bulan berjalan",
      icon: Calendar,
      highlight: false,
    },
    {
      label: "Pendapatan Minggu Ini",
      value: formatRupiah(summary.weekEarnings),
      sub: "Minggu berjalan",
      icon: TrendingUp,
      highlight: false,
    },
    {
      label: "Pesanan Berhasil",
      value: `${summary.completedOrders} Pesanan`,
      sub: "Selesai & terbayar",
      icon: CheckCircle2,
      highlight: false,
    },
  ];

  const history = data?.history ?? [];
  const pagination = data?.pagination;

  return (
    <section className="space-y-6" aria-labelledby="earnings-heading">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          {pageTitle ? (
            <h1 id="earnings-heading" className="text-h2 text-text-primary">
              Informasi Pendapatan
            </h1>
          ) : (
            <h2 id="earnings-heading" className="text-h3 text-text-primary">
              Informasi Pendapatan
            </h2>
          )}
          <p className="text-body text-text-secondary">
            Pantau pemasukan bersih Anda dari transaksi penyewaan yang sudah selesai dan dibayar.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="card p-4 border-status-danger-border bg-status-danger-bg text-sm text-status-danger-text flex items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => fetchEarnings(period, page)}
            className="btn-secondary btn-sm shrink-0"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Earnings KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {earningsCards.map((card) => (
          <div
            key={card.label}
            className={
              card.highlight
                ? "card p-4 border-brand-200 bg-gradient-to-br from-brand-50/70 to-white"
                : "card p-4"
            }
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-caption text-text-secondary">{card.label}</p>
                <p className="text-h4 text-text-primary mt-1 truncate">{card.value}</p>
                <p className="text-[11px] text-text-tertiary mt-0.5">{card.sub}</p>
              </div>
              <div
                className={
                  card.highlight
                    ? "w-10 h-10 rounded-lg bg-brand-600 text-white flex items-center justify-center shrink-0"
                    : "w-10 h-10 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0"
                }
              >
                <card.icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Earnings Chart */}
      <EarningsChart
        data={data?.chart ?? []}
        period={period}
        onPeriodChange={(nextPeriod) => setPeriod(nextPeriod)}
        loading={refreshing && !data}
      />

      {/* Earnings History Table */}
      <div className="card overflow-hidden">
        <div className="p-5 sm:px-6 border-b border-border flex items-center justify-between gap-3">
          <div>
            <h3 className="text-h4 text-text-primary">Riwayat Pendapatan</h3>
            <p className="text-caption text-text-secondary mt-0.5">
              Daftar transaksi penyewaan selesai yang menghasilkan pendapatan.
            </p>
          </div>
          {pagination && pagination.total > 0 && (
            <div className="flex items-center gap-2 shrink-0">
              <span className="badge bg-brand-50 text-brand-700">
                {pagination.total} transaksi
              </span>
              <button
                type="button"
                onClick={() => {
                  const csv = buildCsvContent(
                    ["ID Booking", "Barang", "Penyewa", "Tanggal Transaksi", "Durasi (Hari)", "Pendapatan (Rp)", "Total Dibayar (Rp)", "Status"],
                    history.map((item) => [
                      item.id,
                      item.productTitle,
                      item.renterName,
                      formatDateShort(item.transactionDate),
                      item.rentalDays,
                      item.earningsAmount,
                      item.grandTotal,
                      item.bookingStatus,
                    ])
                  );
                  downloadCsvFile(`pendapatan-rentara-hal-${page}.csv`, csv);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-secondary transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                Ekspor CSV
              </button>
            </div>
          )}
        </div>

        {history.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-12 w-12" strokeWidth={1.5} />}
            title="Belum Ada Riwayat Pendapatan"
            description="Pendapatan akan tercatat otomatis setelah pesanan penyewaan produk Anda dibayar dan selesai."
            action={{ label: "Kelola Produk Saya", href: "/my-products" }}
            className="py-12"
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-secondary border-b border-border text-xs font-semibold text-text-secondary uppercase tracking-wider">
                    <th className="py-3 px-6">Barang</th>
                    <th className="py-3 px-4">Penyewa</th>
                    <th className="py-3 px-4">Tanggal Transaksi</th>
                    <th className="py-3 px-4">Durasi</th>
                    <th className="py-3 px-4 text-right">Total Pembayaran</th>
                    <th className="py-3 px-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {history.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-brand-50/30 transition-colors"
                    >
                      <td className="py-3.5 px-6 max-w-[260px]">
                        <Link
                          href={`/bookings/${item.id}`}
                          className="font-medium text-text-primary hover:text-brand-600 inline-flex items-center gap-1.5 truncate max-w-full"
                        >
                          <span className="truncate">{item.productTitle}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-text-tertiary" />
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 text-text-secondary whitespace-nowrap">
                        {item.renterName}
                      </td>
                      <td className="py-3.5 px-4 text-text-secondary whitespace-nowrap">
                        {formatDateShort(item.transactionDate)}
                      </td>
                      <td className="py-3.5 px-4 text-text-secondary whitespace-nowrap">
                        {item.rentalDays} hari
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <p className="font-semibold text-brand-700">
                          {formatRupiah(item.earningsAmount)}
                        </p>
                        {item.grandTotal !== item.earningsAmount && (
                          <p className="text-[11px] text-text-tertiary">
                            Dibayar penyewa: {formatRupiah(item.grandTotal)}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <StatusBadge type="booking" status={item.bookingStatus} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile list cards */}
            <div className="md:hidden divide-y divide-border">
              {history.map((item) => (
                <Link
                  key={item.id}
                  href={`/bookings/${item.id}`}
                  className="block p-4 hover:bg-surface-secondary transition-colors space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-text-primary text-sm line-clamp-1">
                      {item.productTitle}
                    </p>
                    <StatusBadge type="booking" status={item.bookingStatus} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-text-secondary">
                    <span>Penyewa: {item.renterName}</span>
                    <span>{item.rentalDays} hari</span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-text-tertiary">
                      {formatDateShort(item.transactionDate)}
                    </span>
                    <div className="text-right">
                      <span className="text-sm font-semibold text-brand-700">
                        {formatRupiah(item.earningsAmount)}
                      </span>
                      {item.grandTotal !== item.earningsAmount && (
                        <p className="text-[11px] text-text-tertiary">
                          Dibayar: {formatRupiah(item.grandTotal)}
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="px-6 py-3 border-t border-border bg-surface-secondary flex items-center justify-between text-xs text-text-secondary">
                <span>
                  Halaman {pagination.page} dari {pagination.totalPages}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={!pagination.hasPrev || refreshing}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-border bg-white hover:bg-surface-tertiary disabled:opacity-50 disabled:cursor-not-allowed"
                    aria-label="Halaman sebelumnya"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!pagination.hasNext || refreshing}
                    onClick={() => setPage((p) => p + 1)}
                    className="p-1.5 rounded-lg border border-border bg-white hover:bg-surface-tertiary disabled:opacity-50 disabled:cursor-not-allowed"
                    aria-label="Halaman berikutnya"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
