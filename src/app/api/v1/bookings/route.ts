import { NextRequest } from "next/server";
import { successResponse, createdResponse, errorResponse, validationError, requireAuth, requireActiveUser, conflictError, businessRuleError } from "@/lib/api-utils";
import { createBookingSchema, bookingsQuerySchema } from "@/lib/validations";
import * as bookingService from "@/services/booking.service";
import * as notificationService from "@/services/notification.service";
import { getPaginationMeta } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const sp = request.nextUrl.searchParams;
    const parsed = bookingsQuerySchema.safeParse({
      role: sp.get("role") || undefined,
      page: sp.get("page") || undefined,
      limit: sp.get("limit") || undefined,
      status: sp.get("status") || undefined,
      q: sp.get("q") || undefined,
      startDate: sp.get("startDate") || undefined,
      endDate: sp.get("endDate") || undefined,
    });
    if (!parsed.success) return validationError(parsed.error);

    const { role, page, limit, status, q, startDate, endDate } = parsed.data;

    // Auto-expire overdue unpaid bookings for this user
    await bookingService.expireOverdueBookings(user!.id);

    const { bookings, total, tabCounts, overallTotal } =
      await bookingService.getUserBookings(user!.id, role, {
        page,
        limit,
        status,
        q,
        startDate,
        endDate,
      });
    const pagination = getPaginationMeta(total, page, limit);

    return successResponse({ bookings, pagination, tabCounts, overallTotal });
  } catch (err) {
    console.error("GET /api/v1/bookings error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user, error } = await requireActiveUser();
    if (error) return error;

    const body = await request.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const booking = await bookingService.createBooking(user!.id, parsed.data);

    // Notify owner
    try {
      await notificationService.notifyBookingRequest(booking);
    } catch {}

    return createdResponse(booking);
  } catch (err: any) {
    if (err.message === "PRODUCT_NOT_FOUND") return errorResponse("NOT_FOUND", "Produk tidak ditemukan.", 404);
    if (err.message === "PRODUCT_NOT_AVAILABLE") return businessRuleError("PRODUCT_NOT_AVAILABLE", "Produk tidak tersedia saat ini.");
    if (err.message === "CANNOT_BOOK_OWN_PRODUCT") return businessRuleError("CANNOT_BOOK_OWN", "Anda tidak dapat menyewa produk sendiri.");
    if (err.message === "BOOKING_CONFLICT") return conflictError("BOOKING_CONFLICT", "Produk tidak tersedia pada periode yang dipilih.");
    if (err.message === "INVALID_DATE_RANGE") return businessRuleError("INVALID_DATES", "Tanggal selesai harus setelah tanggal mulai.");
    console.error("POST /api/v1/bookings error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
