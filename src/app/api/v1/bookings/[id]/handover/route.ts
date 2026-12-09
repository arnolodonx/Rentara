import { errorResponse, successResponse, requireAuth, forbiddenError, businessRuleError, notFoundError } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const booking = await prisma.booking.findUnique({ where: { id: params.id } });
    if (!booking) return notFoundError("Booking tidak ditemukan.");
    if (booking.renterId !== user!.id && booking.ownerId !== user!.id) return forbiddenError();

    const validStatuses = ["CONFIRMED", "READY_FOR_HANDOVER"];
    if (!validStatuses.includes(booking.status)) {
      return businessRuleError("INVALID_STATUS", "Status booking tidak sesuai untuk serah terima.");
    }

    const body = await request.json().catch(() => ({}));
    const isOwner = booking.ownerId === user!.id;

    const handover = await prisma.handover.create({
      data: {
        bookingId: params.id,
        status: isOwner ? "CONFIRMED_BY_OWNER" : "CONFIRMED_BY_RENTER",
        location: body.location,
        notes: body.notes,
        confirmedAt: new Date(),
      },
    });

    // Check if both parties have confirmed
    const allHandovers = await prisma.handover.findMany({ where: { bookingId: params.id } });
    const ownerConfirmed = allHandovers.some(h => h.status === "CONFIRMED_BY_OWNER");
    const renterConfirmed = allHandovers.some(h => h.status === "CONFIRMED_BY_RENTER");

    if (ownerConfirmed && renterConfirmed) {
      await prisma.booking.update({
        where: { id: params.id },
        data: { status: "ON_RENTAL" },
      });
    } else {
      await prisma.booking.update({
        where: { id: params.id },
        data: { status: "READY_FOR_HANDOVER" },
      });
    }

    return successResponse(handover);
  } catch (err) {
    console.error("POST /bookings/[id]/handover error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
