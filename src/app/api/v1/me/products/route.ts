import { requireAuth } from "@/lib/api-utils";
import { getUserProducts } from "@/services/product.service";
import { successResponse, serverError } from "@/lib/api-utils";
import { getPaginationMeta } from "@/lib/utils";
import type { ProductStatus } from "@prisma/client";

export async function GET(request: Request) {
  const { user, error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "20", 10);
  const status = (searchParams.get("status") as ProductStatus | null) || undefined;

  try {
    const { products, total } = await getUserProducts(user!.id, { page, limit, status });
    return successResponse({
      products,
      pagination: getPaginationMeta(total, page, limit),
    });
  } catch (err) {
    console.error("[GET /me/products]", err);
    return serverError();
  }
}
