import { errorResponse, successResponse, requireAuth, forbiddenError, businessRuleError, validationError } from "@/lib/api-utils";
import { rejectBookingSchema } from "@/lib/validations";
import * as bookingService from "@/services/booking.service";
import * as notificationService from "@/services/notification.service";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const body = await request.json();
    const parsed = rejectBookingSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const booking = await bookingService.rejectBooking(params.id, user!.id, parsed.data.reason);
    try { await notificationService.notifyBookingRejected({ renterId: booking.renterId, id: booking.id }); } catch {}
    return successResponse(booking);
  } catch (err: any) {
    if (err.message === "BOOKING_NOT_FOUND") return errorResponse("NOT_FOUND", "Booking tidak ditemukan.", 404);
    if (err.message === "FORBIDDEN") return forbiddenError();
    if (err.message === "INVALID_STATUS") return businessRuleError("INVALID_STATUS", "Booking tidak dapat ditolak dalam status ini.");
    console.error("POST /bookings/[id]/reject error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
