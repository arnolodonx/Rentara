import { errorResponse, successResponse, createdResponse, requireAuth, forbiddenError, businessRuleError, notFoundError, validationError } from "@/lib/api-utils";
import { createDisputeSchema } from "@/lib/validations";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const booking = await prisma.booking.findUnique({ where: { id: params.id } });
    if (!booking) return notFoundError("Booking tidak ditemukan.");
    if (booking.renterId !== user!.id && booking.ownerId !== user!.id) return forbiddenError();

    const disputeableStatuses = ["ON_RENTAL", "RETURN_PENDING", "COMPLETED"];
    if (!disputeableStatuses.includes(booking.status)) {
      return businessRuleError("INVALID_STATUS", "Sengketa tidak dapat dibuka dalam status booking ini.");
    }

    const existing = await prisma.dispute.findUnique({ where: { bookingId: params.id } });
    if (existing) return businessRuleError("DISPUTE_EXISTS", "Sengketa sudah dibuka untuk booking ini.");

    const body = await request.json();
    const parsed = createDisputeSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const dispute = await prisma.$transaction(async (tx) => {
      const d = await tx.dispute.create({
        data: {
          bookingId: params.id,
          openedById: user!.id,
          reason: parsed.data.reason,
          description: parsed.data.description,
          status: "OPEN",
        },
      });
      await tx.booking.update({
        where: { id: params.id },
        data: { status: "DISPUTED" },
      });
      // Hold deposit settlement
      await tx.deposit.updateMany({
        where: { bookingId: params.id, status: { in: ["HELD", "RELEASE_PENDING"] } },
        data: { status: "DISPUTED" },
      });
      return d;
    });

    return createdResponse(dispute);
  } catch (err) {
    console.error("POST /bookings/[id]/disputes error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
