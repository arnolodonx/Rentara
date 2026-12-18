import { errorResponse, successResponse, requireAuth, forbiddenError, businessRuleError, notFoundError, validationError } from "@/lib/api-utils";
import { returnInspectionSchema } from "@/lib/validations";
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

    const isOwner = booking.ownerId === user!.id;
    const isRenter = booking.renterId === user!.id;
    if (!isOwner && !isRenter) return forbiddenError();

    const filterEvidence = (keys?: string[]) =>
      (keys || []).filter((k) => k.startsWith("/") && k.includes(`/bookings/${params.id}/`));

    // Renter initiates return when ON_RENTAL
    if (isRenter && !isOwner) {
      if (booking.status !== "ON_RENTAL") {
        return businessRuleError("INVALID_STATUS", "Status booking tidak sesuai untuk pengembalian.");
      }

      const rawBody = await request.json().catch(() => ({}));
      const renterEvidence = Array.isArray(rawBody?.evidenceKeys)
        ? filterEvidence(rawBody.evidenceKeys.filter((x: unknown): x is string => typeof x === "string"))
        : [];

      const [updatedInspection] = await prisma.$transaction([
        prisma.returnInspection.upsert({
          where: { bookingId: params.id },
          update: {
            status: "PENDING",
            ...(renterEvidence.length > 0 ? { evidenceKeys: { push: renterEvidence } } : {}),
          },
          create: {
            bookingId: params.id,
            status: "PENDING",
            damageFound: false,
            evidenceKeys: renterEvidence,
          },
        }),
        prisma.booking.update({
          where: { id: params.id },
          data: { status: "RETURN_PENDING" },
        }),
      ]);

      try {
        await notificationService.createNotification({
          userId: booking.ownerId,
          type: "RETURN_REMINDER",
          title: "Barang Siap Diinspeksi (Pengembalian)",
          message: `Penyewa telah menandai pengembalian "${booking.product.title}". Silakan lakukan inspeksi pengembalian.`,
          link: `/bookings/${booking.id}`,
        });
      } catch {}

      return successResponse(updatedInspection);
    }

    // Owner performs return inspection
    if (booking.status !== "ON_RENTAL" && booking.status !== "RETURN_PENDING") {
      return businessRuleError("INVALID_STATUS", "Status booking tidak sesuai untuk pengembalian.");
    }

    const body = await request.json();
    const parsed = returnInspectionSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const ownerEvidence = filterEvidence(parsed.data.evidenceKeys);
    const existingInspection = await prisma.returnInspection.findUnique({
      where: { bookingId: params.id },
      select: { evidenceKeys: true },
    });
    const mergedEvidence = Array.from(
      new Set([...(existingInspection?.evidenceKeys || []), ...ownerEvidence])
    );

    const inspection = await prisma.returnInspection.upsert({
      where: { bookingId: params.id },
      update: {
        status: parsed.data.damageFound ? "INSPECTED" : "COMPLETED",
        damageFound: parsed.data.damageFound,
        damageNotes: parsed.data.damageNotes,
        evidenceKeys: mergedEvidence,
        inspectedAt: new Date(),
      },
      create: {
        bookingId: params.id,
        status: parsed.data.damageFound ? "INSPECTED" : "COMPLETED",
        damageFound: parsed.data.damageFound,
        damageNotes: parsed.data.damageNotes,
        evidenceKeys: mergedEvidence,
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
      try {
        await notificationService.createNotification({
          userId: booking.renterId,
          type: "RETURN_COMPLETED",
          title: "Pengembalian Selesai & Deposit Dilepas",
          message: `Inspeksi pengembalian "${booking.product.title}" selesai tanpa kerusakan. Transaksi dinyatakan selesai.`,
          link: `/bookings/${booking.id}`,
        });
      } catch {}
    } else {
      await prisma.booking.update({
        where: { id: params.id },
        data: { status: "RETURN_PENDING" },
      });
      try {
        await notificationService.createNotification({
          userId: booking.renterId,
          type: "RETURN_REMINDER",
          title: "Catatan Kerusakan Saat Pengembalian",
          message: `Pemilik melaporkan catatan kondisi pada pengembalian "${booking.product.title}". Periksa detail booking atau ajukan sengketa jika diperlukan.`,
          link: `/bookings/${booking.id}`,
        });
      } catch {}
    }

    return successResponse(inspection);
  } catch (err) {
    console.error("POST /bookings/[id]/return error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
