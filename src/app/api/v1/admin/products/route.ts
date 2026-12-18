import { requireRole, successResponse, serverError } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { getPaginationMeta } from "@/lib/utils";
import { Prisma, ProductStatus } from "@prisma/client";

export async function GET(request: Request) {
  const { error } = await requireRole("ADMIN");
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "20", 10)));
  const status = searchParams.get("status") || undefined;
  const q = searchParams.get("q")?.trim() || "";

  try {
    const where: Prisma.ProductWhereInput = {};
    if (status && status !== "ALL") {
      where.status = status as ProductStatus;
    }
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { owner: { name: { contains: q, mode: "insensitive" } } },
        { owner: { email: { contains: q, mode: "insensitive" } } },
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          owner: { select: { id: true, name: true, email: true, universityName: true } },
          category: { select: { id: true, name: true } },
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
          _count: { select: { bookings: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    return successResponse({
      products,
      pagination: getPaginationMeta(total, page, limit),
    });
  } catch (err) {
    console.error("[GET /admin/products]", err);
    return serverError();
  }
}
