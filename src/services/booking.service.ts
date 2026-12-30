import { prisma } from "@/lib/prisma";
import { ACTIVE_BOOKING_STATUSES } from "@/lib/booking-rules";
import {
  buildBookingsWhereClause,
  summarizeBookingTabCounts,
} from "@/lib/booking-filters";
import { calculateRentalDays, calculateGrandTotal } from "@/lib/utils";
import type { BookingStatus, Prisma } from "@prisma/client";

export async function checkAvailability(productId: string, startAt: Date, endAt: Date, excludeBookingId?: string) {
  const where: Prisma.BookingWhereInput = {
    productId,
    status: { in: ACTIVE_BOOKING_STATUSES },
    startAt: { lt: endAt },
    endAt: { gt: startAt },
  };
  if (excludeBookingId) where.id = { not: excludeBookingId };

  const [conflict, blocked] = await Promise.all([
    prisma.booking.findFirst({ where }),
    prisma.availabilityBlock.findFirst({
      where: {
        productId,
        startAt: { lt: endAt },
        endAt: { gt: startAt },
      },
    }),
  ]);
  return !conflict && !blocked;
}

export async function createBooking(
  renterId: string,
  data: { productId: string; startAt: string; endAt: string; renterNote?: string }
) {
  const product = await prisma.product.findUnique({ where: { id: data.productId } });
  if (!product) throw new Error("PRODUCT_NOT_FOUND");
  if (product.status !== "ACTIVE" || !product.isAvailable) throw new Error("PRODUCT_NOT_AVAILABLE");
  if (product.ownerId === renterId) throw new Error("CANNOT_BOOK_OWN_PRODUCT");

  const startAt = new Date(data.startAt);
  const endAt = new Date(data.endAt);
  if (endAt <= startAt) throw new Error("INVALID_DATE_RANGE");

  const available = await checkAvailability(data.productId, startAt, endAt);
  if (!available) throw new Error("BOOKING_CONFLICT");

  const rentalDays = calculateRentalDays(startAt, endAt);
  const { subtotal, serviceFee, grandTotal } = calculateGrandTotal(product.pricePerDay, rentalDays);

  return prisma.booking.create({
    data: {
      renterId,
      ownerId: product.ownerId,
      productId: data.productId,
      status: "PENDING_OWNER",
      startAt,
      endAt,
      rentalDays,
      pricePerDay: product.pricePerDay,
      subtotal,
      serviceFee,
      grandTotal,
      depositAmount: product.depositAmount,
      renterNote: data.renterNote,
    },
    include: {
      product: { include: { images: { take: 1 } } },
      renter: { select: { id: true, name: true, email: true } },
      owner: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function approveBooking(bookingId: string, ownerId: string) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking) throw new Error("BOOKING_NOT_FOUND");
  if (booking.ownerId !== ownerId) throw new Error("FORBIDDEN");
  if (booking.status !== "PENDING_OWNER") throw new Error("INVALID_STATUS");

  const paymentDeadlineHours = parseInt(process.env.PAYMENT_DEADLINE_HOURS || "2", 10);
  const paymentDeadline = new Date(Date.now() + paymentDeadlineHours * 60 * 60 * 1000);

  return prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: "AWAITING_PAYMENT",
      approvedAt: new Date(),
      paymentDeadline,
    },
    include: {
      product: { include: { images: { take: 1 } } },
      renter: { select: { id: true, name: true } },
    },
  });
}

export async function rejectBooking(bookingId: string, ownerId: string, reason: string) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking) throw new Error("BOOKING_NOT_FOUND");
  if (booking.ownerId !== ownerId) throw new Error("FORBIDDEN");
  if (booking.status !== "PENDING_OWNER") throw new Error("INVALID_STATUS");

  return prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: "REJECTED",
      rejectionReason: reason,
    },
  });
}

export async function cancelBooking(bookingId: string, userId: string, note?: string) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking) throw new Error("BOOKING_NOT_FOUND");
  if (booking.renterId !== userId && booking.ownerId !== userId) throw new Error("FORBIDDEN");

  const cancellableStatuses: BookingStatus[] = ["PENDING_OWNER", "AWAITING_PAYMENT", "CONFIRMED"];
  if (!cancellableStatuses.includes(booking.status)) throw new Error("CANNOT_CANCEL");

  const now = new Date();

  return prisma.$transaction(async (tx) => {
    if (booking.status === "CONFIRMED") {
      const paidPayments = await tx.payment.findMany({
        where: { bookingId, status: "PAID" },
      });

      for (const payment of paidPayments) {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: "REFUNDED",
            refundedAt: now,
            refundAmount: payment.amount,
          },
        });

        await tx.paymentEvent.create({
          data: {
            paymentId: payment.id,
            eventType: "PAYMENT_REFUNDED",
            eventKey: `${payment.idempotencyKey}-refund-${now.getTime()}`,
            payload: {
              refundAmount: payment.amount,
              cancelledBy: userId,
              simulatedAt: now.toISOString(),
            },
          },
        });
      }

      const deposit = await tx.deposit.findUnique({ where: { bookingId } });
      if (deposit && deposit.status === "HELD") {
        await tx.deposit.update({
          where: { id: deposit.id },
          data: {
            status: "RELEASED",
            releasedAt: now,
            deductionReason: "Booking dibatalkan — simulasi deposit dikembalikan penuh",
          },
        });
      }
    }

    return tx.booking.update({
      where: { id: bookingId },
      data: {
        status: "CANCELLED",
        cancellationNote: note,
        cancelledAt: now,
      },
    });
  });
}

export async function getBookingById(id: string) {
  return prisma.booking.findUnique({
    where: { id },
    include: {
      product: { include: { images: { orderBy: { sortOrder: "asc" }, take: 3 }, category: true } },
      renter: { select: { id: true, name: true, email: true, avatarUrl: true, phone: true, address: true } },
      owner: { select: { id: true, name: true, email: true, avatarUrl: true, phone: true } },
      payments: { include: { events: true }, orderBy: { createdAt: "desc" } },
      deposit: true,
      handovers: { orderBy: { createdAt: "desc" } },
      returnInspection: true,
      dispute: true,
      reviews: { include: { author: { select: { id: true, name: true } } } },
    },
  });
}

export async function getUserBookings(
  userId: string,
  role: "renter" | "owner",
  params: {
    page?: number;
    limit?: number;
    status?: BookingStatus;
    q?: string;
    startDate?: string;
    endDate?: string;
  }
) {
  const { page = 1, limit = 10, status, q, startDate, endDate } = params;
  const where = buildBookingsWhereClause(userId, role, {
    status,
    q,
    startDate,
    endDate,
  });
  const baseFilterWhere = buildBookingsWhereClause(userId, role, {
    q,
    startDate,
    endDate,
  });
  const roleOnlyWhere: Prisma.BookingWhereInput =
    role === "renter" ? { renterId: userId } : { ownerId: userId };

  const [bookings, total, statusGroups, overallTotal] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: {
        product: { include: { images: { take: 1 } } },
        renter: { select: { id: true, name: true } },
        owner: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.booking.count({ where }),
    prisma.booking.groupBy({
      by: ["status"],
      where: baseFilterWhere,
      _count: { _all: true },
    }),
    prisma.booking.count({ where: roleOnlyWhere }),
  ]);

  const tabCounts = summarizeBookingTabCounts(statusGroups);

  return { bookings, total, tabCounts, overallTotal };
}

export async function completeBooking(bookingId: string) {
  return prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: "COMPLETED",
      completedAt: new Date(),
    },
  });
}

export async function expireOverdueBookings(userId?: string) {
  const now = new Date();
  const where: Prisma.BookingWhereInput = {
    status: "AWAITING_PAYMENT",
    paymentDeadline: { lt: now },
  };
  if (userId) {
    where.OR = [{ renterId: userId }, { ownerId: userId }];
  }

  return prisma.booking.updateMany({
    where,
    data: {
      status: "EXPIRED",
      expiredAt: now,
    },
  });
}
