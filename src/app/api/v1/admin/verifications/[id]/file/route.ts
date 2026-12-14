import { readFile } from "fs/promises";
import { join } from "path";
import {
  forbiddenError,
  notFoundError,
  requireAuth,
  serverError,
} from "@/lib/api-utils";
import { getUploadBaseDir, resolveSafeStoragePath } from "@/lib/upload";
import { prisma } from "@/lib/prisma";

const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const doc = await prisma.verificationDocument.findUnique({
      where: { id: params.id },
      select: { id: true, userId: true, storageKey: true },
    });
    if (!doc) return notFoundError("Dokumen verifikasi tidak ditemukan.");

    if (user!.role !== "ADMIN" && doc.userId !== user!.id) {
      return forbiddenError("Anda tidak memiliki akses ke dokumen ini.");
    }

    const uploadRoot = join(process.cwd(), getUploadBaseDir());
    const filePath = resolveSafeStoragePath(uploadRoot, doc.storageKey);
    if (!filePath) {
      return notFoundError("Lokasi file dokumen tidak valid.");
    }

    const buffer = await readFile(filePath).catch(() => null);
    if (!buffer) {
      return notFoundError("File dokumen tidak ditemukan di penyimpanan.");
    }

    const ext = doc.storageKey.split(".").pop()?.toLowerCase() || "jpg";
    const contentType = EXT_TO_MIME[ext] || "application/octet-stream";

    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    console.error("[GET /api/v1/admin/verifications/:id/file]", err);
    return serverError();
  }
}
