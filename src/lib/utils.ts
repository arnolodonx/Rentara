import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { toZonedTime } from "date-fns-tz";
// Status types defined locally to avoid requiring prisma generate for client-side usage
type BookingStatus = "PENDING_OWNER" | "REJECTED" | "AWAITING_PAYMENT" | "CONFIRMED" | "READY_FOR_HANDOVER" | "ON_RENTAL" | "RETURN_PENDING" | "COMPLETED" | "CANCELLED" | "EXPIRED" | "DISPUTED";
type PaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED" | "EXPIRED" | "REFUND_PENDING" | "PARTIALLY_REFUNDED" | "REFUNDED";
type DepositStatus = "NOT_REQUIRED" | "PENDING" | "HELD" | "RELEASE_PENDING" | "PARTIALLY_DEDUCTED" | "RELEASED" | "DISPUTED";
type DisputeStatus = "OPEN" | "UNDER_REVIEW" | "RESOLVED_FAVOR_RENTER" | "RESOLVED_FAVOR_OWNER" | "RESOLVED_COMPROMISE" | "CLOSED";
type ProductCondition = "NEW" | "LIKE_NEW" | "GOOD" | "FAIR";

// ─── Class Name Utility ───────────────────────────────

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Currency Formatting ──────────────────────────────

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

// ─── Date Formatting (Asia/Jakarta) ───────────────────

const TZ = "Asia/Jakarta";

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const zoned = toZonedTime(d, TZ);
  return format(zoned, "d MMMM yyyy", { locale: localeId });
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const zoned = toZonedTime(d, TZ);
  return format(zoned, "d MMMM yyyy, HH:mm", { locale: localeId });
}

export function formatDateShort(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const zoned = toZonedTime(d, TZ);
  return format(zoned, "d MMM yyyy", { locale: localeId });
}

export function formatRelative(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return formatDistanceToNow(d, { addSuffix: true, locale: localeId });
}

// ─── Slug Generation ──────────────────────────────────

export function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/g, "");
  return `${base || "produk"}-${Date.now().toString(36)}`;
}

// ─── Status Labels (Indonesian) ───────────────────────

export const bookingStatusLabels: Record<BookingStatus, string> = {
  PENDING_OWNER: "Menunggu Persetujuan",
  REJECTED: "Ditolak",
  AWAITING_PAYMENT: "Menunggu Pembayaran",
  CONFIRMED: "Dikonfirmasi",
  READY_FOR_HANDOVER: "Siap Serah Terima",
  ON_RENTAL: "Sedang Disewa",
  RETURN_PENDING: "Menunggu Pengembalian",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
  EXPIRED: "Kedaluwarsa",
  DISPUTED: "Dalam Sengketa",
};

export const bookingStatusColors: Record<BookingStatus, string> = {
  PENDING_OWNER: "badge-warning",
  REJECTED: "badge-danger",
  AWAITING_PAYMENT: "badge-warning",
  CONFIRMED: "badge-info",
  READY_FOR_HANDOVER: "badge-info",
  ON_RENTAL: "badge-info",
  RETURN_PENDING: "badge-warning",
  COMPLETED: "badge-success",
  CANCELLED: "badge-neutral",
  EXPIRED: "badge-neutral",
  DISPUTED: "badge-danger",
};

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  UNPAID: "Belum Dibayar",
  PENDING: "Menunggu",
  PAID: "Dibayar",
  FAILED: "Gagal",
  EXPIRED: "Kedaluwarsa",
  REFUND_PENDING: "Menunggu Refund",
  PARTIALLY_REFUNDED: "Refund Sebagian",
  REFUNDED: "Direfund",
};

export const depositStatusLabels: Record<DepositStatus, string> = {
  NOT_REQUIRED: "Tidak Diperlukan",
  PENDING: "Menunggu",
  HELD: "Ditahan",
  RELEASE_PENDING: "Menunggu Pelepasan",
  PARTIALLY_DEDUCTED: "Dipotong Sebagian",
  RELEASED: "Dilepas",
  DISPUTED: "Dalam Sengketa",
};

export const disputeStatusLabels: Record<DisputeStatus, string> = {
  OPEN: "Terbuka",
  UNDER_REVIEW: "Sedang Ditinjau",
  RESOLVED_FAVOR_RENTER: "Diselesaikan (Penyewa)",
  RESOLVED_FAVOR_OWNER: "Diselesaikan (Pemilik)",
  RESOLVED_COMPROMISE: "Diselesaikan (Kompromi)",
  CLOSED: "Ditutup",
};

export const conditionLabels: Record<ProductCondition, string> = {
  NEW: "Baru",
  LIKE_NEW: "Seperti Baru",
  GOOD: "Baik",
  FAIR: "Cukup",
};

export const productStatusLabels: Record<string, string> = {
  DRAFT: "Draft",
  ACTIVE: "Aktif",
  PAUSED: "Dijeda",
  ARCHIVED: "Diarsipkan",
};

// ─── Rental Calculation ───────────────────────────────

export function calculateRentalDays(startAt: Date, endAt: Date): number {
  const diffMs = endAt.getTime() - startAt.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function calculateServiceFee(subtotal: number): number {
  const rawPercent = parseInt(process.env.SERVICE_FEE_PERCENT || "5", 10);
  const rawMinimum = parseInt(process.env.SERVICE_FEE_MINIMUM || "1000", 10);
  const percent = Number.isFinite(rawPercent) && rawPercent >= 0 ? rawPercent : 5;
  const minimum = Number.isFinite(rawMinimum) && rawMinimum >= 0 ? rawMinimum : 1000;
  const fee = Math.round((subtotal * percent) / 100);
  return Math.max(fee, minimum);
}

export function calculateGrandTotal(
  pricePerDay: number,
  days: number,
): { subtotal: number; serviceFee: number; grandTotal: number } {
  const subtotal = pricePerDay * days;
  const serviceFee = calculateServiceFee(subtotal);
  const grandTotal = subtotal + serviceFee;
  return { subtotal, serviceFee, grandTotal };
}

// ─── Pagination ───────────────────────────────────────

export function getPaginationMeta(total: number, page: number, limit: number) {
  const safeLimit = limit > 0 ? limit : 1;
  const totalPages = Math.ceil(Math.max(0, total) / safeLimit);
  return {
    total: Math.max(0, total),
    page,
    limit: safeLimit,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}
