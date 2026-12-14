import { NextRequest } from "next/server";
import { requireAuth, serverError, successResponse, validationError } from "@/lib/api-utils";
import { myProductsQuerySchema } from "@/lib/validations";
import { getUserProducts } from "@/services/product.service";
import { getPaginationMeta } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const { user, error } = await requireAuth();
  if (error) return error;

  const rawParams = Object.fromEntries(request.nextUrl.searchParams);
  const cleanedParams = Object.fromEntries(
    Object.entries(rawParams).filter(([, value]) => value !== "")
  );

  const parsed = myProductsQuerySchema.safeParse(cleanedParams);
  if (!parsed.success) {
    return validationError(parsed.error);
  }

  try {
    const { page, limit, q, category, priceRange, availability, status, sort } =
      parsed.data;
    const { products, total, totalOwned } = await getUserProducts(user!.id, {
      page,
      limit,
      q,
      category,
      priceRange,
      availability,
      status,
      sort,
    });
    return successResponse({
      products,
      totalOwned,
      pagination: getPaginationMeta(total, page, limit),
    });
  } catch (err) {
    console.error("[GET /me/products]", err);
    return serverError();
  }
}
