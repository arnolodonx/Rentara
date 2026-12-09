import { NextRequest } from "next/server";
import { successResponse, errorResponse, requireAuth, notFoundError, forbiddenError } from "@/lib/api-utils";
import * as bookingService from "@/services/booking.service";

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const booking = await bookingService.getBookingById(params.id);
    if (!booking) return notFoundError("Booking tidak ditemukan.");
    if (booking.renterId !== user!.id && booking.ownerId !== user!.id && user!.role !== "ADMIN") {
      return forbiddenError("Anda tidak memiliki akses ke booking ini.");
    }

    return successResponse(booking);
  } catch (err) {
    console.error("GET /api/v1/bookings/[id] error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
