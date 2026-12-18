import {
  errorResponse,
  successResponse,
  validationError,
  requireAuth,
  forbiddenError,
  notFoundError,
  businessRuleError,
} from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { simulatePaymentSchema } from "@/lib/validations";
import * as paymentService from "@/services/payment.service";
import * as notificationService from "@/services/notification.service";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const rawBody = await request.json().catch(() => ({}));
    const parsed = simulatePaymentSchema.safeParse(rawBody ?? {});
    if (!parsed.success) return validationError(parsed.error);

    const result = await paymentService.processPaymentForBooking(
      params.id,
      user!.id,
      parsed.data
    );

    // Send payment simulation notification (best-effort)
    try {
      const booking = await prisma.booking.findUnique({
        where: { id: params.id },
        include: { product: { select: { title: true } } },
      });
      if (booking) {
        if (result.status === "PAID") {
          await notificationService.createNotification({
            userId: booking.ownerId,
            type: "PAYMENT_RECEIVED",
            title: "Simulasi Pembayaran Diterima",
            message: `Pembayaran simulasi untuk booking "${booking.product.title}" (${booking.bookingCode}) berhasil diproses.`,
            link: `/bookings/${booking.id}`,
          });
        } else if (result.status === "FAILED") {
          await notificationService.createNotification({
            userId: booking.renterId,
            type: "PAYMENT_FAILED",
            title: "Simulasi Pembayaran Gagal",
            message: `Simulasi pembayaran untuk booking "${booking.product.title}" (${booking.bookingCode}) gagal. Silakan coba lagi.`,
            link: `/bookings/${booking.id}`,
          });
        }
      }
    } catch {}

    return successResponse(result);
  } catch (err: any) {
    if (err.message === "BOOKING_NOT_FOUND") return notFoundError("Booking tidak ditemukan.");
    if (err.message === "FORBIDDEN") return forbiddenError();
    if (err.message === "INVALID_STATUS") return businessRuleError("INVALID_STATUS", "Pembayaran tidak dapat dilakukan dalam status ini.");
    if (err.message === "PAYMENT_EXPIRED") return businessRuleError("PAYMENT_EXPIRED", "Batas waktu pembayaran telah lewat.");
    console.error("POST /bookings/[id]/payments error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const booking = await prisma.booking.findUnique({
      where: { id: params.id },
      select: { renterId: true, ownerId: true },
    });
    if (!booking) return notFoundError("Booking tidak ditemukan.");
    if (booking.renterId !== user!.id && booking.ownerId !== user!.id && user!.role !== "ADMIN") {
      return forbiddenError();
    }

    const payments = await paymentService.getPaymentsByBooking(params.id);
    return successResponse(payments);
  } catch (err) {
    console.error("GET /bookings/[id]/payments error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
