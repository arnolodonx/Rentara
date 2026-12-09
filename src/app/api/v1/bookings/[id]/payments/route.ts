import { errorResponse, successResponse, requireAuth, forbiddenError, businessRuleError } from "@/lib/api-utils";
import * as paymentService from "@/services/payment.service";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const result = await paymentService.processPaymentForBooking(params.id, user!.id);
    return successResponse(result);
  } catch (err: any) {
    if (err.message === "BOOKING_NOT_FOUND") return errorResponse("NOT_FOUND", "Booking tidak ditemukan.", 404);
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

    const payments = await paymentService.getPaymentsByBooking(params.id);
    return successResponse(payments);
  } catch (err) {
    console.error("GET /bookings/[id]/payments error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
