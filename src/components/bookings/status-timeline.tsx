import { Check, Clock, AlertTriangle, XCircle } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

interface BookingStatusTimelineProps {
  status: string;
  createdAt: string;
  approvedAt?: string | null;
  paidAt?: string | null;
  cancelledAt?: string | null;
  rejectedAt?: string | null;
  expiredAt?: string | null;
  completedAt?: string | null;
}

const STANDARD_STEPS = [
  { key: "PENDING_OWNER", label: "Pengajuan" },
  { key: "AWAITING_PAYMENT", label: "Disetujui & Bayar" },
  { key: "CONFIRMED", label: "Terkonfirmasi" },
  { key: "ON_RENTAL", label: "Masa Sewa" },
  { key: "RETURN_PENDING", label: "Pengembalian" },
  { key: "COMPLETED", label: "Selesai" },
] as const;

function getStepIndex(status: string): number {
  switch (status) {
    case "PENDING_OWNER":
      return 0;
    case "AWAITING_PAYMENT":
      return 1;
    case "CONFIRMED":
    case "READY_FOR_HANDOVER":
      return 2;
    case "ON_RENTAL":
      return 3;
    case "RETURN_PENDING":
      return 4;
    case "COMPLETED":
      return 5;
    default:
      return -1;
  }
}

export function BookingStatusTimeline({
  status,
  createdAt,
  approvedAt,
  paidAt,
  cancelledAt,
  rejectedAt,
  expiredAt,
  completedAt,
}: BookingStatusTimelineProps) {
  const isTerminalAlt = ["REJECTED", "CANCELLED", "EXPIRED"].includes(status);
  const isDisputed = status === "DISPUTED";
  const currentIdx = getStepIndex(status);

  const stepTimestamps: Record<string, string | null | undefined> = {
    PENDING_OWNER: createdAt,
    AWAITING_PAYMENT: approvedAt,
    CONFIRMED: paidAt,
    COMPLETED: completedAt,
  };

  return (
    <div className="card p-4 space-y-3" aria-label="Linimasa status booking">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-text-primary text-sm">Linimasa Status Booking</h2>
        {isDisputed && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-status-danger-text">
            <AlertTriangle className="h-3.5 w-3.5" /> Dalam Sengketa
          </span>
        )}
        {isTerminalAlt && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-text-tertiary">
            <XCircle className="h-3.5 w-3.5" />
            {status === "REJECTED" && `Ditolak${rejectedAt ? ` • ${formatDateTime(rejectedAt)}` : ""}`}
            {status === "CANCELLED" && `Dibatalkan${cancelledAt ? ` • ${formatDateTime(cancelledAt)}` : ""}`}
            {status === "EXPIRED" && `Kedaluwarsa${expiredAt ? ` • ${formatDateTime(expiredAt)}` : ""}`}
          </span>
        )}
      </div>

      <ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {STANDARD_STEPS.map((step, idx) => {
          const done = !isTerminalAlt && !isDisputed && idx < currentIdx;
          const active = !isTerminalAlt && !isDisputed && idx === currentIdx;
          const ts = stepTimestamps[step.key];

          return (
            <li
              key={step.key}
              className={`rounded-lg border p-2.5 text-xs transition-colors ${
                done
                  ? "border-accent-300 bg-accent-50/70 text-accent-900"
                  : active
                    ? "border-brand-400 bg-brand-50 text-brand-900 font-medium"
                    : "border-border-primary bg-surface-secondary/40 text-text-tertiary"
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <span
                  className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] ${
                    done
                      ? "bg-accent-600 text-white"
                      : active
                        ? "bg-brand-600 text-white"
                        : "bg-surface-tertiary text-text-tertiary"
                  }`}
                >
                  {done ? <Check className="h-2.5 w-2.5" /> : idx + 1}
                </span>
                <span className="truncate">{step.label}</span>
              </div>
              {ts ? (
                <p className="text-[11px] opacity-80 truncate">{formatDateTime(ts)}</p>
              ) : active ? (
                <p className="text-[11px] opacity-80 flex items-center gap-1">
                  <Clock className="h-2.5 w-2.5" /> Tahap saat ini
                </p>
              ) : (
                <p className="text-[11px] opacity-60">—</p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
