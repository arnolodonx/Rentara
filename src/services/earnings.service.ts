import { prisma } from "@/lib/prisma";
import { getPaginationMeta } from "@/lib/utils";
import type { Prisma } from "@prisma/client";
import {
  format,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
  subWeeks,
  endOfWeek,
} from "date-fns";
import { id as localeId } from "date-fns/locale";
import { toZonedTime } from "date-fns-tz";

const TZ = "Asia/Jakarta";

export type EarningsPeriod = "daily" | "weekly" | "monthly";

export interface EarningsSummary {
  totalEarnings: number;
  monthEarnings: number;
  weekEarnings: number;
  completedOrders: number;
}

export interface EarningsChartPoint {
  key: string;
  label: string;
  rangeLabel: string;
  amount: number;
  orders: number;
}

export interface EarningsHistoryItem {
  id: string;
  productId: string;
  productTitle: string;
  productSlug: string;
  renterName: string;
  transactionDate: string;
  rentalDays: number;
  earningsAmount: number;
  grandTotal: number;
  bookingStatus: string;
  paymentStatus: string;
}

export interface OwnerEarningsResult {
  summary: EarningsSummary;
  period: EarningsPeriod;
  chart: EarningsChartPoint[];
  history: EarningsHistoryItem[];
  pagination: ReturnType<typeof getPaginationMeta>;
}

/**
 * Shared filter ensuring only genuinely completed and paid rental bookings
 * (with no refunded rental payments) are counted once per booking.
 */
function buildCompletedEarningsWhere(ownerId: string): Prisma.BookingWhereInput {
  return {
    ownerId,
    status: "COMPLETED",
    payments: {
      some: {
        purpose: "RENTAL",
        status: "PAID",
      },
      none: {
        purpose: "RENTAL",
        status: { in: ["REFUNDED", "REFUND_PENDING"] },
      },
    },
  };
}

function resolveTransactionDate(booking: {
  completedAt: Date | null;
  paidAt: Date | null;
  updatedAt: Date;
}): Date {
  return booking.completedAt ?? booking.paidAt ?? booking.updatedAt;
}

function buildChartBuckets(period: EarningsPeriod, nowZoned: Date): EarningsChartPoint[] {
  if (period === "daily") {
    const today = startOfDay(nowZoned);
    return Array.from({ length: 14 }, (_, idx) => {
      const day = subDays(today, 13 - idx);
      return {
        key: format(day, "yyyy-MM-dd"),
        label: format(day, "d MMM", { locale: localeId }),
        rangeLabel: format(day, "EEEE, d MMMM yyyy", { locale: localeId }),
        amount: 0,
        orders: 0,
      };
    });
  }

  if (period === "weekly") {
    const currentWeekStart = startOfWeek(nowZoned, { weekStartsOn: 1 });
    return Array.from({ length: 8 }, (_, idx) => {
      const weekStart = subWeeks(currentWeekStart, 7 - idx);
      const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
      return {
        key: format(weekStart, "yyyy-MM-dd"),
        label: format(weekStart, "d MMM", { locale: localeId }),
        rangeLabel: `${format(weekStart, "d MMM", { locale: localeId })} – ${format(weekEnd, "d MMM yyyy", { locale: localeId })}`,
        amount: 0,
        orders: 0,
      };
    });
  }

  const currentMonthStart = startOfMonth(nowZoned);
  return Array.from({ length: 12 }, (_, idx) => {
    const monthDate = subMonths(currentMonthStart, 11 - idx);
    return {
      key: format(monthDate, "yyyy-MM"),
      label: format(monthDate, "MMM", { locale: localeId }),
      rangeLabel: format(monthDate, "MMMM yyyy", { locale: localeId }),
      amount: 0,
      orders: 0,
    };
  });
}

function getBucketKey(dateZoned: Date, period: EarningsPeriod): string {
  if (period === "daily") {
    return format(startOfDay(dateZoned), "yyyy-MM-dd");
  }
  if (period === "weekly") {
    return format(startOfWeek(dateZoned, { weekStartsOn: 1 }), "yyyy-MM-dd");
  }
  return format(startOfMonth(dateZoned), "yyyy-MM");
}

/**
 * Aggregates verified owner earnings, period chart series, and paginated transaction history.
 */
export async function getOwnerEarnings(
  ownerId: string,
  params: { period?: EarningsPeriod; page?: number; limit?: number } = {}
): Promise<OwnerEarningsResult> {
  const period: EarningsPeriod = params.period ?? "daily";
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(50, Math.max(1, params.limit ?? 10));

  const where = buildCompletedEarningsWhere(ownerId);

  const [completedBookings, totalCount, historyRows] = await Promise.all([
    prisma.booking.findMany({
      where,
      select: {
        id: true,
        subtotal: true,
        completedAt: true,
        paidAt: true,
        updatedAt: true,
      },
    }),
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      select: {
        id: true,
        status: true,
        rentalDays: true,
        subtotal: true,
        grandTotal: true,
        completedAt: true,
        paidAt: true,
        updatedAt: true,
        product: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
        renter: {
          select: {
            name: true,
          },
        },
        payments: {
          where: { purpose: "RENTAL", status: "PAID" },
          select: { status: true },
          take: 1,
        },
      },
      orderBy: [
        { completedAt: { sort: "desc", nulls: "last" } },
        { paidAt: { sort: "desc", nulls: "last" } },
        { updatedAt: "desc" },
      ],
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  const nowZoned = toZonedTime(new Date(), TZ);
  const currentMonthStart = startOfMonth(nowZoned);
  const currentWeekStart = startOfWeek(nowZoned, { weekStartsOn: 1 });

  const buckets = buildChartBuckets(period, nowZoned);
  const bucketMap = new Map(buckets.map((b) => [b.key, b]));

  let totalEarnings = 0;
  let monthEarnings = 0;
  let weekEarnings = 0;

  for (const booking of completedBookings) {
    const amount = booking.subtotal;
    totalEarnings += amount;

    const txDateZoned = toZonedTime(resolveTransactionDate(booking), TZ);
    if (txDateZoned >= currentMonthStart) {
      monthEarnings += amount;
    }
    if (txDateZoned >= currentWeekStart) {
      weekEarnings += amount;
    }

    const bucket = bucketMap.get(getBucketKey(txDateZoned, period));
    if (bucket) {
      bucket.amount += amount;
      bucket.orders += 1;
    }
  }

  const history: EarningsHistoryItem[] = historyRows.map((row) => ({
    id: row.id,
    productId: row.product.id,
    productTitle: row.product.title,
    productSlug: row.product.slug,
    renterName: row.renter.name,
    transactionDate: resolveTransactionDate(row).toISOString(),
    rentalDays: row.rentalDays,
    earningsAmount: row.subtotal,
    grandTotal: row.grandTotal,
    bookingStatus: row.status,
    paymentStatus: row.payments[0]?.status ?? "PAID",
  }));

  return {
    summary: {
      totalEarnings,
      monthEarnings,
      weekEarnings,
      completedOrders: completedBookings.length,
    },
    period,
    chart: buckets,
    history,
    pagination: getPaginationMeta(totalCount, page, limit),
  };
}
