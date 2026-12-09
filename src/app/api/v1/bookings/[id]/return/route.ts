import { errorResponse, successResponse, requireAuth, forbiddenError, businessRuleError, notFoundError, validationError } from "@/lib/api-utils";
import { returnInspectionSchema } from "@/lib/validations";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const booking = await prisma.booking.findUnique({ where: { id: params.id } });
    if (!booking) return notFoundError("Booking tidak ditemukan.");

    const isOwner = booking.ownerId === user!.id;
    const isRenter = booking.renterId === user!.id;
    if (!isOwner && !isRenter) return forbiddenError();

    // Renter initiates return when ON_RENTAL
    if (isRenter && !isOwner) {
      if (booking.status !== "ON_RENTAL") {
        return businessRuleError("INVALID_STATUS", "Status booking tidak sesuai untuk pengembalian.");
      }

      const [updatedInspection] = await prisma.$transaction([
        prisma.returnInspection.upsert({
          where: { bookingId: params.id },
          update: { status: "PENDING" },
          create: {
            bookingId: params.id,
            status: "PENDING",
            damageFound: false,
          },
        }),
        prisma.booking.update({
          where: { id: params.id },
          data: { status: "RETURN_PENDING" },
        }),
      ]);

      return successResponse(updatedInspection);
    }

    // Owner performs return inspection
    if (booking.status !== "ON_RENTAL" && booking.status !== "RETURN_PENDING") {
      return businessRuleError("INVALID_STATUS", "Status booking tidak sesuai untuk pengembalian.");
    }

    const body = await request.json();
    const parsed = returnInspectionSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const inspection = await prisma.returnInspection.upsert({
      where: { bookingId: params.id },
      update: {
        status: parsed.data.damageFound ? "INSPECTED" : "COMPLETED",
        damageFound: parsed.data.damageFound,
        damageNotes: parsed.data.damageNotes,
        inspectedAt: new Date(),
      },
      create: {
        bookingId: params.id,
        status: parsed.data.damageFound ? "INSPECTED" : "COMPLETED",
        damageFound: parsed.data.damageFound,
        damageNotes: parsed.data.damageNotes,
        inspectedAt: new Date(),
      },
    });

    // If no damage, complete the booking
    if (!parsed.data.damageFound) {
      await prisma.booking.update({
        where: { id: params.id },
        data: { status: "COMPLETED", completedAt: new Date() },
      });
      // Release deposit if held
      await prisma.deposit.updateMany({
        where: { bookingId: params.id, status: "HELD" },
        data: { status: "RELEASED", releasedAt: new Date() },
      });
    } else {
      await prisma.booking.update({
        where: { id: params.id },
        data: { status: "RETURN_PENDING" },
      });
    }

    return successResponse(inspection);
  } catch (err) {
    console.error("POST /bookings/[id]/return error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
