import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";

export async function createPayment(bookingId: string, userId: string, idempotencyKey: string) {
  // Check idempotency
  const existing = await prisma.payment.findUnique({ where: { idempotencyKey } });
  if (existing) return existing;

  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking) throw new Error("BOOKING_NOT_FOUND");
  if (booking.renterId !== userId) throw new Error("FORBIDDEN");
  if (booking.status !== "AWAITING_PAYMENT") throw new Error("INVALID_STATUS");

  if (booking.paymentDeadline && new Date() > booking.paymentDeadline) {
    await prisma.booking.update({ where: { id: bookingId }, data: { status: "EXPIRED", expiredAt: new Date() } });
    throw new Error("PAYMENT_EXPIRED");
  }

  return prisma.$transaction(async (tx) => {
    // Create rental payment
    const payment = await tx.payment.create({
      data: {
        bookingId,
        purpose: "RENTAL",
        status: "PENDING",
        amount: booking.grandTotal,
        idempotencyKey,
      },
    });

    // Create payment event
    await tx.paymentEvent.create({
      data: {
        paymentId: payment.id,
        eventType: "PAYMENT_INITIATED",
        eventKey: `${idempotencyKey}-init`,
        payload: { amount: booking.grandTotal, bookingId },
      },
    });

    return payment;
  });
}

export async function simulatePaymentSuccess(paymentId: string) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { id: paymentId } });
    if (!payment) throw new Error("PAYMENT_NOT_FOUND");
    if (payment.status !== "PENDING") throw new Error("INVALID_STATUS");

    const updated = await tx.payment.update({
      where: { id: paymentId },
      data: { status: "PAID", paidAt: new Date() },
    });

    await tx.paymentEvent.create({
      data: {
        paymentId,
        eventType: "PAYMENT_SUCCESS",
        eventKey: `${payment.idempotencyKey}-success-${Date.now()}`,
        payload: { simulatedAt: new Date().toISOString() },
      },
    });

    // Update booking status
    const booking = await tx.booking.update({
      where: { id: payment.bookingId },
      data: { status: "CONFIRMED", paidAt: new Date() },
    });

    // Create deposit record if applicable
    if (booking.depositAmount > 0) {
      await tx.deposit.upsert({
        where: { bookingId: booking.id },
        update: { status: "HELD", amount: booking.depositAmount },
        create: {
          bookingId: booking.id,
          status: "HELD",
          amount: booking.depositAmount,
        },
      });
    }

    return updated;
  });
}

export async function simulatePaymentFailure(paymentId: string, reason?: string) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { id: paymentId } });
    if (!payment) throw new Error("PAYMENT_NOT_FOUND");
    if (payment.status !== "PENDING") throw new Error("INVALID_STATUS");

    const updated = await tx.payment.update({
      where: { id: paymentId },
      data: { status: "FAILED", failedAt: new Date() },
    });

    await tx.paymentEvent.create({
      data: {
        paymentId,
        eventType: "PAYMENT_FAILED",
        eventKey: `${payment.idempotencyKey}-failed-${Date.now()}`,
        payload: {
          simulatedAt: new Date().toISOString(),
          reason: reason || "Simulasi kegagalan pembayaran oleh pengguna",
        },
      },
    });

    return updated;
  });
}

export async function processPaymentForBooking(
  bookingId: string,
  userId: string,
  options?: {
    outcome?: "SUCCESS" | "FAILED";
    idempotencyKey?: string;
    reason?: string;
  }
) {
  const idempotencyKey = options?.idempotencyKey || `pay-${bookingId}-${userId}-${Date.now()}`;
  const payment = await createPayment(bookingId, userId, idempotencyKey);

  // Return existing terminal result on idempotent replay
  if (payment.status !== "PENDING") {
    return payment;
  }

  if (options?.outcome === "FAILED") {
    return simulatePaymentFailure(payment.id, options.reason);
  }
  return simulatePaymentSuccess(payment.id);
}

export async function getPaymentsByBooking(bookingId: string) {
  return prisma.payment.findMany({
    where: { bookingId },
    include: { events: { orderBy: { createdAt: "asc" } } },
    orderBy: { createdAt: "desc" },
  });
}
