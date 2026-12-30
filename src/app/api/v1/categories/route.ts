import { successResponse, errorResponse } from "@/lib/api-utils";
import { CACHE_HEADERS } from "@/lib/cache-headers";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { products: { where: { status: "ACTIVE" } } } } },
    });
    const response = successResponse(categories);
    response.headers.set("Cache-Control", CACHE_HEADERS.categories);
    return response;
  } catch (err) {
    console.error("GET /api/v1/categories error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
