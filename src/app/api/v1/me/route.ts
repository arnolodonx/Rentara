import { NextRequest } from "next/server";
import { successResponse, errorResponse, validationError, requireAuth, forbiddenError } from "@/lib/api-utils";
import { updateProfileSchema } from "@/lib/validations";
import * as userService from "@/services/user.service";

export async function GET() {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const fullUser = await userService.getUserById(user!.id);
    if (!fullUser) return errorResponse("NOT_FOUND", "User tidak ditemukan.", 404);

    const { passwordHash, ...safeUser } = fullUser;
    const stats = await userService.getUserStats(user!.id);
    return successResponse({ ...safeUser, stats });
  } catch (err) {
    console.error("GET /api/v1/me error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    if (parsed.data.email) {
      const existing = await userService.getUserByEmail(parsed.data.email);
      if (existing && existing.id !== user!.id) {
        return errorResponse("EMAIL_EXISTS", "Email sudah digunakan oleh akun lain.", 409);
      }
    }

    const updated = await userService.updateProfile(user!.id, parsed.data);
    const { passwordHash, ...safeUser } = updated;
    return successResponse(safeUser);
  } catch (err) {
    console.error("PATCH /api/v1/me error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
