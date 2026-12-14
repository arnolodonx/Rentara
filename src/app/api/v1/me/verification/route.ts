import { mkdir, writeFile } from "fs/promises";
import { join } from "path";
import {
  businessRuleError,
  createdResponse,
  requireAuth,
  serverError,
  successResponse,
} from "@/lib/api-utils";
import {
  generateUniqueFilename,
  getUploadBaseDir,
  validateUploadedImage,
} from "@/lib/upload";
import { prisma } from "@/lib/prisma";

const MAX_KTM_SIZE = 5 * 1024 * 1024; // 5 MB

export async function GET() {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const documents = await prisma.verificationDocument.findMany({
      where: { userId: user!.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        documentType: true,
        status: true,
        reviewNote: true,
        reviewedAt: true,
        createdAt: true,
      },
    });
    return successResponse(documents);
  } catch (err) {
    console.error("[GET /api/v1/me/verification]", err);
    return serverError();
  }
}

export async function POST(request: Request) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const pendingDoc = await prisma.verificationDocument.findFirst({
      where: { userId: user!.id, status: "PENDING" },
    });
    if (pendingDoc) {
      return businessRuleError(
        "VERIFICATION_PENDING",
        "Anda masih memiliki pengajuan verifikasi yang sedang ditinjau admin."
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const documentTypeRaw = (formData.get("documentType") as string | null) || "KTM";
    const documentType = ["KTM", "SURAT_AKTIF"].includes(documentTypeRaw)
      ? documentTypeRaw
      : "KTM";

    const validation = await validateUploadedImage(file, MAX_KTM_SIZE, "5 MB");
    if (!validation.ok) {
      return businessRuleError(validation.code, validation.message);
    }

    // Store private verification documents outside public/
    const privateDir = join(
      process.cwd(),
      getUploadBaseDir(),
      "verifications",
      user!.id
    );
    await mkdir(privateDir, { recursive: true });

    const filename = generateUniqueFilename(validation.ext);
    const filePath = join(privateDir, filename);
    await writeFile(filePath, validation.buffer);

    const storageKey = `verifications/${user!.id}/${filename}`;
    const doc = await prisma.verificationDocument.create({
      data: {
        userId: user!.id,
        documentType,
        storageKey,
        status: "PENDING",
      },
      select: {
        id: true,
        documentType: true,
        status: true,
        reviewNote: true,
        createdAt: true,
      },
    });

    return createdResponse(doc);
  } catch (err) {
    console.error("[POST /api/v1/me/verification]", err);
    return serverError();
  }
}
