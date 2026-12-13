import { NextRequest } from "next/server";
import {
  requireAuth,
  serverError,
  successResponse,
  validationError,
} from "@/lib/api-utils";
import { nearbyUsersQuerySchema } from "@/lib/validations";
import { findNearbyUsers } from "@/services/user.service";

export async function GET(request: NextRequest) {
  const { user, error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const parsed = nearbyUsersQuerySchema.safeParse({
    lat: searchParams.get("lat") ?? undefined,
    lng: searchParams.get("lng") ?? undefined,
    radiusKm: searchParams.get("radiusKm") ?? undefined,
    limit: searchParams.get("limit") ?? undefined,
  });

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  try {
    const data = await findNearbyUsers(user!.id, parsed.data);
    return successResponse(data);
  } catch (err) {
    console.error("[GET /api/v1/users/nearby]", err);
    return serverError();
  }
}
