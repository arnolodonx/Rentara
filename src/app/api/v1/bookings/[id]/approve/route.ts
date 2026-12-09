import { errorResponse, successResponse, requireAuth, forbiddenError, businessRuleError } from "@/lib/api-utils";
import * as bookingService from "@/services/booking.service";
import * as notificationService from "@/services/notification.service";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const booking = await bookingService.approveBooking(params.id, user!.id);
    try { await notificationService.notifyBookingApproved(booking); } catch {}
    return successResponse(booking);
  } catch (err: any) {
    if (err.message === "BOOKING_NOT_FOUND") return errorResponse("NOT_FOUND", "Booking tidak ditemukan.", 404);
    if (err.message === "FORBIDDEN") return forbiddenError();
    if (err.message === "INVALID_STATUS") return businessRuleError("INVALID_STATUS", "Booking tidak dapat disetujui dalam status ini.");
    console.error("POST /bookings/[id]/approve error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
