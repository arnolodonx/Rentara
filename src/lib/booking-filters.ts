import type { BookingStatus, Prisma } from "@prisma/client";

export type OwnerBookingTabValue = "ALL" | "PENDING_OWNER" | "CONFIRMED" | "COMPLETED";

export type OwnerBookingTabCounts = Record<OwnerBookingTabValue, number>;

export const EMPTY_OWNER_BOOKING_TAB_COUNTS: OwnerBookingTabCounts = {
  ALL: 0,
  PENDING_OWNER: 0,
  CONFIRMED: 0,
  COMPLETED: 0,
};

export const OWNER_BOOKING_TABS: {
  label: string;
  filterLabel: string;
  value: OwnerBookingTabValue;
}[] = [
  { label: "Semua", filterLabel: "Semua Status", value: "ALL" },
  { label: "Menunggu", filterLabel: "Menunggu", value: "PENDING_OWNER" },
  { label: "Aktif", filterLabel: "Aktif", value: "CONFIRMED" },
  { label: "Selesai", filterLabel: "Selesai", value: "COMPLETED" },
];

export interface BookingFilterInput {
  q?: string;
  status?: BookingStatus;
  startDate?: string;
  endDate?: string;
}

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Parses YYYY-MM-DD date strings into Asia/Jakarta day boundaries (inclusive).
 */
export function parseJakartaDateBounds(
  startDate?: string,
  endDate?: string
): { startBound?: Date; endBound?: Date } {
  let startBound: Date | undefined;
  let endBound: Date | undefined;

  if (startDate && DATE_ONLY_REGEX.test(startDate)) {
    const parsed = new Date(`${startDate}T00:00:00.000+07:00`);
    if (!Number.isNaN(parsed.getTime())) {
      startBound = parsed;
    }
  }

  if (endDate && DATE_ONLY_REGEX.test(endDate)) {
    const parsed = new Date(`${endDate}T23:59:59.999+07:00`);
    if (!Number.isNaN(parsed.getTime())) {
      endBound = parsed;
    }
  }

  return { startBound, endBound };
}

/**
 * Validates that endDate is not earlier than startDate when both are provided.
 */
export function isValidFilterDateRange(
  startDate?: string,
  endDate?: string
): boolean {
  if (!startDate || !endDate) return true;
  if (!DATE_ONLY_REGEX.test(startDate) || !DATE_ONLY_REGEX.test(endDate)) {
    return false;
  }
  return endDate >= startDate;
}

/**
 * Builds a Prisma where clause combining ownership role, status, keyword search,
 * and overlapping rental period dates.
 */
export function buildBookingsWhereClause(
  userId: string,
  role: "renter" | "owner",
  filters: BookingFilterInput
): Prisma.BookingWhereInput {
  const andConditions: Prisma.BookingWhereInput[] = [
    role === "renter" ? { renterId: userId } : { ownerId: userId },
  ];

  if (filters.status) {
    andConditions.push({ status: filters.status });
  }

  const keyword = filters.q?.trim();
  if (keyword) {
    const counterpartFilter: Prisma.BookingWhereInput =
      role === "owner"
        ? { renter: { name: { contains: keyword, mode: "insensitive" } } }
        : { owner: { name: { contains: keyword, mode: "insensitive" } } };

    andConditions.push({
      OR: [
        { product: { title: { contains: keyword, mode: "insensitive" } } },
        counterpartFilter,
      ],
    });
  }

  const { startBound, endBound } = parseJakartaDateBounds(
    filters.startDate,
    filters.endDate
  );

  if (startBound && endBound) {
    andConditions.push({
      startAt: { lte: endBound },
      endAt: { gte: startBound },
    });
  } else if (startBound) {
    andConditions.push({
      endAt: { gte: startBound },
    });
  } else if (endBound) {
    andConditions.push({
      startAt: { lte: endBound },
    });
  }

  return andConditions.length === 1 ? andConditions[0] : { AND: andConditions };
}

/**
 * Aggregates grouped Prisma booking status counts into tab totals for
 * Semua, Menunggu, Aktif, and Selesai.
 */
export function summarizeBookingTabCounts(
  groups: Array<{ status: BookingStatus; _count: { _all: number } }>
): OwnerBookingTabCounts {
  const counts: OwnerBookingTabCounts = { ...EMPTY_OWNER_BOOKING_TAB_COUNTS };

  for (const row of groups) {
    const rowCount = row._count._all;
    counts.ALL += rowCount;
    if (
      row.status === "PENDING_OWNER" ||
      row.status === "CONFIRMED" ||
      row.status === "COMPLETED"
    ) {
      counts[row.status] += rowCount;
    }
  }

  return counts;
}
