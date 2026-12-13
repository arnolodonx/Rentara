import { randomBytes } from "crypto";
import { mkdir, unlink, writeFile } from "fs/promises";
import { join, resolve, sep } from "path";
import {
  businessRuleError,
  requireAuth,
  serverError,
  successResponse,
} from "@/lib/api-utils";
import { getUserById, updateAvatarUrl } from "@/services/user.service";

const MAX_AVATAR_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIME_TYPES = new Map<string, string[]>([
  ["image/jpeg", ["jpg", "jpeg"]],
  ["image/png", ["png"]],
  ["image/webp", ["webp"]],
]);

function getUploadBaseDir() {
  return (process.env.UPLOAD_DIR || "uploads").replace(/^\.?\//, "");
}

function getUserAvatarDir(userId: string) {
  return join(process.cwd(), "public", getUploadBaseDir(), "avatars", userId);
}

function hasValidImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

async function removeLocalAvatarIfOwned(avatarUrl: string | null | undefined, userId: string) {
  if (!avatarUrl) return;
  const uploadDir = getUploadBaseDir();
  const expectedPrefix = `/${uploadDir}/avatars/${userId}/`;
  if (!avatarUrl.startsWith(expectedPrefix)) return;

  const userDir = resolve(getUserAvatarDir(userId));
  const candidatePath = resolve(join(process.cwd(), "public", avatarUrl.replace(/^\//, "")));
  if (!candidatePath.startsWith(userDir + sep)) return;

  try {
    await unlink(candidatePath);
  } catch {
    // Ignore missing files on disk
  }
}

export async function POST(request: Request) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file || typeof file === "string") {
      return businessRuleError("NO_FILE", "Pilih file foto terlebih dahulu.");
    }

    const allowedExtensions = ALLOWED_MIME_TYPES.get(file.type);
    if (!allowedExtensions) {
      return businessRuleError(
        "INVALID_FILE_TYPE",
        "Format foto tidak didukung. Gunakan JPG, JPEG, PNG, atau WEBP."
      );
    }

    const originalExt = file.name.split(".").pop()?.toLowerCase() || "";
    const ext = allowedExtensions.includes(originalExt) ? originalExt : allowedExtensions[0];

    if (file.size <= 0) {
      return businessRuleError("EMPTY_FILE", "File foto tidak valid atau kosong.");
    }

    if (file.size > MAX_AVATAR_SIZE) {
      return businessRuleError(
        "FILE_TOO_LARGE",
        "Ukuran foto melebihi batas maksimal 2 MB."
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!hasValidImageMagicBytes(buffer, file.type)) {
      return businessRuleError(
        "INVALID_FILE_CONTENT",
        "Konten file tidak sesuai dengan format JPG, JPEG, PNG, atau WEBP."
      );
    }

    const existingUser = await getUserById(user!.id);
    if (!existingUser) {
      return businessRuleError("USER_NOT_FOUND", "Pengguna tidak ditemukan.");
    }

    const uploadDir = getUploadBaseDir();
    const avatarDir = getUserAvatarDir(user!.id);
    await mkdir(avatarDir, { recursive: true });

    const filename = `${Date.now()}-${randomBytes(6).toString("hex")}.${ext}`;
    const filePath = join(avatarDir, filename);
    await writeFile(filePath, buffer);

    const avatarUrl = `/${uploadDir}/avatars/${user!.id}/${filename}`;
    const updated = await updateAvatarUrl(user!.id, avatarUrl);

    await removeLocalAvatarIfOwned(existingUser.avatarUrl, user!.id);

    return successResponse(updated);
  } catch (err) {
    console.error("[POST /api/v1/me/avatar]", err);
    return serverError();
  }
}

export async function DELETE() {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const existingUser = await getUserById(user!.id);
    if (!existingUser) {
      return businessRuleError("USER_NOT_FOUND", "Pengguna tidak ditemukan.");
    }

    const updated = await updateAvatarUrl(user!.id, null);
    await removeLocalAvatarIfOwned(existingUser.avatarUrl, user!.id);

    return successResponse(updated);
  } catch (err) {
    console.error("[DELETE /api/v1/me/avatar]", err);
    return serverError();
  }
}
