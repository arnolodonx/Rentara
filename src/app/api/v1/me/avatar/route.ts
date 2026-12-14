import { mkdir, unlink, writeFile } from "fs/promises";
import { join, resolve, sep } from "path";
import {
  businessRuleError,
  requireAuth,
  serverError,
  successResponse,
} from "@/lib/api-utils";
import {
  generateUniqueFilename,
  getUploadBaseDir,
  validateUploadedImage,
} from "@/lib/upload";
import { getUserById, updateAvatarUrl } from "@/services/user.service";

const MAX_AVATAR_SIZE = 2 * 1024 * 1024; // 2 MB

function getUserAvatarDir(userId: string) {
  return join(process.cwd(), "public", getUploadBaseDir(), "avatars", userId);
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
    const validation = await validateUploadedImage(file, MAX_AVATAR_SIZE, "2 MB");
    if (!validation.ok) {
      return businessRuleError(validation.code, validation.message);
    }

    const existingUser = await getUserById(user!.id);
    if (!existingUser) {
      return businessRuleError("USER_NOT_FOUND", "Pengguna tidak ditemukan.");
    }

    const uploadDir = getUploadBaseDir();
    const avatarDir = getUserAvatarDir(user!.id);
    await mkdir(avatarDir, { recursive: true });

    const filename = generateUniqueFilename(validation.ext);
    const filePath = join(avatarDir, filename);
    await writeFile(filePath, validation.buffer);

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
