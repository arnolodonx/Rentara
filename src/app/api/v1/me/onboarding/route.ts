import { NextRequest } from "next/server";
import {
  errorResponse,
  requireAuth,
  serverError,
  successResponse,
  validationError,
} from "@/lib/api-utils";
import { updateOnboardingSchema } from "@/lib/validations";
import * as userService from "@/services/user.service";

export async function GET() {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const status = await userService.getUserOnboardingStatus(user!.id);
    if (!status) {
      return errorResponse("NOT_FOUND", "Pengguna tidak ditemukan.", 404);
    }

    return successResponse(status);
  } catch (err) {
    console.error("GET /api/v1/me/onboarding error:", err);
    return serverError();
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const body = await request.json();
    const parsed = updateOnboardingSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const updated = await userService.updateOnboardingStatus(
      user!.id,
      parsed.data.completed
    );
    return successResponse(updated);
  } catch (err) {
    console.error("PATCH /api/v1/me/onboarding error:", err);
    return serverError();
  }
}
