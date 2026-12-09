import {
  requireRole,
  successResponse,
  validationError,
  notFoundError,
  serverError,
} from "@/lib/api-utils";
import { verificationActionSchema } from "@/lib/validations";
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
    const parsed = verificationActionSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const doc = await prisma.verificationDocument.findUnique({
      where: { id: params.id },
      include: { user: true },
    });
    if (!doc) return notFoundError("Dokumen verifikasi tidak ditemukan.");

    const { status, reviewNote } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const updatedDoc = await tx.verificationDocument.update({
        where: { id: params.id },
        data: {
          status,
          reviewNote,
          reviewedById: user!.id,
          reviewedAt: new Date(),
        },
      });

      // Update user account status if approved
      if (status === "APPROVED") {
        await tx.user.update({
          where: { id: doc.userId },
          data: { status: "ACTIVE" },
        });
      }

      return updatedDoc;
    });

    // Notify user
    await createNotification(
      doc.userId,
      status === "APPROVED" ? "VERIFICATION_APPROVED" : "VERIFICATION_REJECTED",
      status === "APPROVED" ? "Akun Anda Terverifikasi" : "Verifikasi Ditolak",
      status === "APPROVED"
        ? "Selamat! Akun mahasiswa Anda telah diverifikasi. Anda kini dapat menggunakan semua fitur Rentara."
        : `Maaf, verifikasi Anda ditolak. Alasan: ${reviewNote || "Tidak ada catatan."}`,
    );

    await createAuditLog(user!.id, `VERIFICATION_${status}`, "VerificationDocument", params.id, { reviewNote });

    return successResponse(updated);
  } catch (err) {
    console.error("[PATCH /admin/verifications/:id]", err);
    return serverError();
  }
}
