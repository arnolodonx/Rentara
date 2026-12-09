import {
  requireRole,
  successResponse,
  validationError,
  notFoundError,
  serverError,
} from "@/lib/api-utils";
import { resolveDisputeSchema } from "@/lib/validations";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/services/audit.service";
import { createNotification } from "@/services/notification.service";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireRole("ADMIN");
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = resolveDisputeSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const dispute = await prisma.dispute.findUnique({
      where: { id: params.id },
      include: { booking: { include: { renter: true, owner: true } } },
    });
    if (!dispute) return notFoundError("Sengketa tidak ditemukan.");

    const { status, resolutionNote } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const updatedDispute = await tx.dispute.update({
        where: { id: params.id },
        data: {
          status,
          resolutionNote,
          assignedToId: user!.id,
          resolvedAt: new Date(),
        },
      });

      // Update booking status after resolution
      await tx.booking.update({
        where: { id: dispute.bookingId },
        data: { status: "COMPLETED" },
      });

      // Handle deposit based on resolution
      const deposit = await tx.deposit.findUnique({ where: { bookingId: dispute.bookingId } });
      if (deposit) {
        if (status === "RESOLVED_FAVOR_RENTER") {
          await tx.deposit.update({
            where: { bookingId: dispute.bookingId },
            data: { status: "RELEASED", releasedAt: new Date() },
          });
        } else if (status === "RESOLVED_FAVOR_OWNER") {
          await tx.deposit.update({
            where: { bookingId: dispute.bookingId },
            data: { status: "PARTIALLY_DEDUCTED", deductedAmount: deposit.amount, deductionReason: resolutionNote },
          });
        } else {
          await tx.deposit.update({
            where: { bookingId: dispute.bookingId },
            data: { status: "RELEASED", releasedAt: new Date() },
          });
        }
      }

      return updatedDispute;
    });

    // Notify parties
    const msg = `Sengketa booking Anda telah diperbarui. Status: ${status}. Catatan: ${resolutionNote}`;
    await Promise.all([
      createNotification(dispute.booking.renterId, "DISPUTE_RESOLVED", "Sengketa Diperbarui", msg, `/bookings/${dispute.bookingId}`),
      createNotification(dispute.booking.ownerId, "DISPUTE_RESOLVED", "Sengketa Diperbarui", msg, `/bookings/${dispute.bookingId}`),
    ]);

    await createAuditLog(user!.id, `DISPUTE_${status}`, "Dispute", params.id, { resolutionNote });

    return successResponse(updated);
  } catch (err) {
    console.error("[PATCH /admin/disputes/:id]", err);
    return serverError();
  }
}

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { error } = await requireRole("ADMIN");
  if (error) return error;

  try {
    const dispute = await prisma.dispute.findUnique({
      where: { id: params.id },
      include: {
        booking: {
          include: {
            product: { include: { images: { take: 1 } } },
            renter: { select: { id: true, name: true, email: true } },
            owner: { select: { id: true, name: true, email: true } },
          },
        },
        openedBy: { select: { id: true, name: true, email: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
      },
    });
    if (!dispute) return notFoundError("Sengketa tidak ditemukan.");
    return successResponse(dispute);
  } catch (err) {
    console.error("[GET /admin/disputes/:id]", err);
    return serverError();
  }
}
