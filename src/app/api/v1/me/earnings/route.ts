import { NextRequest } from "next/server";
import { requireAuth, successResponse, serverError, validationError } from "@/lib/api-utils";
import { getOwnerEarnings, type EarningsPeriod } from "@/services/earnings.service";
import { z } from "zod";

const earningsQuerySchema = z.object({
  period: z.enum(["daily", "weekly", "monthly"]).default("daily"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export async function GET(request: NextRequest) {
  const { user, error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const parsed = earningsQuerySchema.safeParse({
    period: searchParams.get("period") ?? undefined,
    page: searchParams.get("page") ?? undefined,
    limit: searchParams.get("limit") ?? undefined,
  });

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  try {
    const data = await getOwnerEarnings(user!.id, {
      period: parsed.data.period as EarningsPeriod,
      page: parsed.data.page,
      limit: parsed.data.limit,
    });
    return successResponse(data);
  } catch (err) {
    console.error("[GET /api/v1/me/earnings]", err);
    return serverError();
  }
}
