import { mkdir, writeFile } from "fs/promises";
import { join } from "path";
import {
  requireAuth,
  createdResponse,
  businessRuleError,
  forbiddenError,
  notFoundError,
  serverError,
} from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import {
  validateUploadedImage,
  generateUniqueFilename,
  getUploadBaseDir,
} from "@/lib/upload";

const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const booking = await prisma.booking.findUnique({
      where: { id: params.id },
      select: { id: true, renterId: true, ownerId: true, status: true },
    });
    if (!booking) return notFoundError("Booking tidak ditemukan.");
    if (
      booking.renterId !== user!.id &&
      booking.ownerId !== user!.id &&
      user!.role !== "ADMIN"
    ) {
      return forbiddenError();
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const rawTarget = String(formData.get("target") || "HANDOVER").toUpperCase();
    if (rawTarget !== "HANDOVER" && rawTarget !== "RETURN") {
      return businessRuleError(
        "INVALID_TARGET",
        "Target bukti harus HANDOVER atau RETURN."
      );
    }

    const validation = await validateUploadedImage(
      file,
      MAX_EVIDENCE_BYTES,
      "5MB"
    );
    if (!validation.ok) {
      return businessRuleError(validation.code, validation.message);
    }

    const uploadDir = getUploadBaseDir();
    const targetFolder = join(
      process.cwd(),
      "public",
      uploadDir,
      "bookings",
      params.id
    );
    await mkdir(targetFolder, { recursive: true });

    const filename = generateUniqueFilename(validation.ext);
    await writeFile(join(targetFolder, filename), validation.buffer);

    const url = `/${uploadDir}/bookings/${params.id}/${filename}`;

    // Attach to existing record if already created
    if (rawTarget === "HANDOVER") {
      const latestHandover = await prisma.handover.findFirst({
        where: { bookingId: params.id },
        orderBy: { createdAt: "desc" },
      });
      if (latestHandover) {
        await prisma.handover.update({
          where: { id: latestHandover.id },
          data: { evidenceKeys: { push: url } },
        });
      }
    } else {
      const existingReturn = await prisma.returnInspection.findUnique({
        where: { bookingId: params.id },
      });
      if (existingReturn) {
        await prisma.returnInspection.update({
          where: { id: existingReturn.id },
          data: { evidenceKeys: { push: url } },
        });
      }
    }

    return createdResponse({ url, target: rawTarget });
  } catch (err) {
    console.error("POST /bookings/[id]/evidence error:", err);
    return serverError();
  }
}
