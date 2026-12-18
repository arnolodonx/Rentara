import {
  errorResponse,
  successResponse,
  requireAuth,
  forbiddenError,
  businessRuleError,
  notFoundError,
  validationError,
} from "@/lib/api-utils";
import { handoverSchema } from "@/lib/validations";
import { prisma } from "@/lib/prisma";
import * as notificationService from "@/services/notification.service";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const booking = await prisma.booking.findUnique({
      where: { id: params.id },
      include: { product: { select: { title: true } } },
    });
    if (!booking) return notFoundError("Booking tidak ditemukan.");
    if (booking.renterId !== user!.id && booking.ownerId !== user!.id) return forbiddenError();

    const validStatuses = ["CONFIRMED", "READY_FOR_HANDOVER"];
    if (!validStatuses.includes(booking.status)) {
      return businessRuleError("INVALID_STATUS", "Status booking tidak sesuai untuk serah terima.");
    }

    const body = await request.json().catch(() => ({}));
    const parsed = handoverSchema.safeParse(body ?? {});
    if (!parsed.success) return validationError(parsed.error);

    const isOwner = booking.ownerId === user!.id;
    const expectedPrefix = `/uploads/bookings/${params.id}/`;
    const safeEvidence = (parsed.data.evidenceKeys || []).filter((k) =>
      k.startsWith("/") && (k.startsWith(expectedPrefix) || k.includes(`/bookings/${params.id}/`))
    );

    const handover = await prisma.handover.create({
      data: {
        bookingId: params.id,
        status: isOwner ? "CONFIRMED_BY_OWNER" : "CONFIRMED_BY_RENTER",
        location: parsed.data.location,
        notes: parsed.data.notes,
        evidenceKeys: safeEvidence,
        confirmedAt: new Date(),
      },
    });

    // Check if both parties have confirmed
    const allHandovers = await prisma.handover.findMany({ where: { bookingId: params.id } });
    const ownerConfirmed = allHandovers.some((h) => h.status === "CONFIRMED_BY_OWNER");
    const renterConfirmed = allHandovers.some((h) => h.status === "CONFIRMED_BY_RENTER");

    const nextStatus = ownerConfirmed && renterConfirmed ? "ON_RENTAL" : "READY_FOR_HANDOVER";
    await prisma.booking.update({
      where: { id: params.id },
      data: { status: nextStatus },
    });

    // Notify counterparty
    try {
      const targetUserId = isOwner ? booking.renterId : booking.ownerId;
      const actorRoleLabel = isOwner ? "Pemilik" : "Penyewa";
      await notificationService.createNotification({
        userId: targetUserId,
        type: "HANDOVER_CONFIRMED",
        title: nextStatus === "ON_RENTAL" ? "Serah Terima Selesai — Masa Sewa Dimulai" : "Konfirmasi Serah Terima Barang",
        message:
          nextStatus === "ON_RENTAL"
            ? `Kedua pihak telah mengonfirmasi serah terima "${booking.product.title}". Masa sewa sekarang aktif.`
            : `${actorRoleLabel} telah mengonfirmasi serah terima "${booking.product.title}". Silakan konfirmasi dari sisi Anda.`,
        link: `/bookings/${booking.id}`,
      });
    } catch {}

    return successResponse(handover);
  } catch (err) {
    console.error("POST /bookings/[id]/handover error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
