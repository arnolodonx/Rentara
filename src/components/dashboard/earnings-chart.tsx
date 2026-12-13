"use client";

import { useState } from "react";
import { BarChart3 } from "lucide-react";
import { cn, formatRupiah } from "@/lib/utils";
import type { EarningsChartPoint, EarningsPeriod } from "@/services/earnings.service";

interface EarningsChartProps {
  data: EarningsChartPoint[];
  period: EarningsPeriod;
  onPeriodChange: (period: EarningsPeriod) => void;
  loading?: boolean;
}

const PERIOD_OPTIONS: { value: EarningsPeriod; label: string; subtitle: string }[] = [
  { value: "daily", label: "Harian", subtitle: "14 hari terakhir" },
  { value: "weekly", label: "Mingguan", subtitle: "8 minggu terakhir" },
  { value: "monthly", label: "Bulanan", subtitle: "12 bulan terakhir" },
];

function formatCompactRupiah(amount: number): string {
  if (amount === 0) return "Rp 0";
  if (amount >= 1_000_000) {
    const jt = amount / 1_000_000;
    return `Rp ${Number.isInteger(jt) ? jt : jt.toFixed(1).replace(".", ",")} jt`;
  }
  if (amount >= 1_000) {
    const rb = amount / 1_000;
    return `Rp ${Number.isInteger(rb) ? rb : rb.toFixed(0)} rb`;
  }
  return formatRupiah(amount);
}

export function EarningsChart({
  data,
  period,
  onPeriodChange,
  loading = false,
}: EarningsChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const maxAmount = Math.max(...data.map((d) => d.amount), 0);
  const scaleMax = maxAmount > 0 ? Math.ceil((maxAmount * 1.15) / 1000) * 1000 : 100_000;
  const periodTotal = data.reduce((sum, d) => sum + d.amount, 0);
  const periodOrders = data.reduce((sum, d) => sum + d.orders, 0);
  const currentMeta = PERIOD_OPTIONS.find((p) => p.value === period) ?? PERIOD_OPTIONS[0];

  const activePoint = activeIndex !== null ? data[activeIndex] : null;
  const yTicks = [scaleMax, Math.round(scaleMax / 2), 0];

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-brand-600" />
            <h3 className="text-h4 text-text-primary">Grafik Pendapatan</h3>
          </div>
          <p className="text-caption text-text-secondary mt-0.5">
            {currentMeta.subtitle} · Total {formatRupiah(periodTotal)} ({periodOrders} transaksi)
          </p>
        </div>

        <div
          className="inline-flex rounded-lg bg-surface-tertiary p-1 self-start sm:self-auto"
          role="group"
          aria-label="Filter periode grafik pendapatan"
        >
          {PERIOD_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                setActiveIndex(null);
                onPeriodChange(option.value);
              }}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium transition-colors",
                period === option.value
                  ? "bg-brand-600 text-white shadow-sm"
                  : "text-text-secondary hover:text-text-primary"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Active bar detail banner (keeps mobile & keyboard users informed without overflow clipping) */}
      <div className="mb-3 min-h-[28px] flex items-center justify-between rounded-lg bg-brand-50/70 border border-brand-100 px-3 py-1.5 text-xs">
        {activePoint ? (
          <>
            <span className="font-medium text-brand-900">{activePoint.rangeLabel}</span>
            <span className="font-semibold text-brand-700">
              {formatRupiah(activePoint.amount)} ({activePoint.orders} pesanan)
            </span>
          </>
        ) : (
          <span className="text-text-secondary">
            {maxAmount > 0
              ? "Arahkan kursor atau ketuk batang grafik untuk melihat detail pendapatan."
              : "Belum ada transaksi pendapatan pada periode ini."}
          </span>
        )}
      </div>

      {loading ? (
        <div className="h-60 flex items-end gap-2 pt-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="flex-1 skeleton h-32 rounded-t" />
          ))}
        </div>
      ) : (
        <div className="relative flex gap-3 pt-2">
          {/* Y-axis ticks */}
          <div className="hidden sm:flex flex-col justify-between h-56 pb-7 text-[11px] text-text-tertiary text-right w-16 shrink-0 select-none">
            {yTicks.map((tick, idx) => (
              <span key={idx}>{formatCompactRupiah(tick)}</span>
            ))}
          </div>

          {/* Plot area */}
          <div className="flex-1 overflow-x-auto pb-1">
            <div className="relative h-56 min-w-[460px] flex flex-col justify-end">
              {/* Grid lines */}
              <div className="absolute inset-0 bottom-7 flex flex-col justify-between pointer-events-none">
                {yTicks.map((_, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      "w-full border-b",
                      idx === yTicks.length - 1
                        ? "border-border-strong"
                        : "border-dashed border-border"
                    )}
                  />
                ))}
              </div>

              {/* Bars */}
              <div className="relative z-10 flex items-end gap-1.5 sm:gap-2 h-full pb-7 px-1">
                {data.map((point, index) => {
                  const heightPercent =
                    point.amount > 0 ? Math.max(4, Math.round((point.amount / scaleMax) * 100)) : 0;
                  const isActive = activeIndex === index;

                  return (
                    <button
                      key={point.key}
                      type="button"
                      onMouseEnter={() => setActiveIndex(index)}
                      onMouseLeave={() => setActiveIndex(null)}
                      onFocus={() => setActiveIndex(index)}
                      onBlur={() => setActiveIndex(null)}
                      onClick={() => setActiveIndex(isActive ? null : index)}
                      className="group flex-1 h-full flex flex-col justify-end items-center focus:outline-none"
                      aria-label={`${point.rangeLabel}: ${formatRupiah(point.amount)} (${point.orders} pesanan)`}
                    >
                      <div className="w-full flex-1 flex items-end justify-center">
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className={cn(
                            "w-full max-w-[34px] rounded-t-md transition-all duration-200",
                            point.amount > 0
                              ? isActive
                                ? "bg-brand-700 shadow-sm"
                                : "bg-brand-500 group-hover:bg-brand-600"
                              : "bg-brand-100/70 min-h-[3px]"
                          )}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* X-axis labels */}
              <div className="absolute bottom-0 inset-x-0 flex gap-1.5 sm:gap-2 px-1">
                {data.map((point, index) => (
                  <span
                    key={point.key}
                    className={cn(
                      "flex-1 text-center text-[11px] truncate select-none",
                      activeIndex === index
                        ? "text-brand-700 font-semibold"
                        : "text-text-tertiary"
                    )}
                  >
                    {point.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
