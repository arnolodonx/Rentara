import { errorResponse, successResponse, requireAuth, forbiddenError, businessRuleError } from "@/lib/api-utils";
import * as bookingService from "@/services/booking.service";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const body = await request.json().catch(() => ({}));
    const booking = await bookingService.cancelBooking(params.id, user!.id, body.note);
    return successResponse(booking);
  } catch (err: any) {
    if (err.message === "BOOKING_NOT_FOUND") return errorResponse("NOT_FOUND", "Booking tidak ditemukan.", 404);
    if (err.message === "FORBIDDEN") return forbiddenError();
    if (err.message === "CANNOT_CANCEL") return businessRuleError("CANNOT_CANCEL", "Booking tidak dapat dibatalkan dalam status ini.");
    console.error("POST /bookings/[id]/cancel error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
