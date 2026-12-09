import { requireRole, successResponse, serverError } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { getPaginationMeta } from "@/lib/utils";

export async function GET(request: Request) {
  const { error } = await requireRole("ADMIN");
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "20", 10);
  const status = searchParams.get("status") || undefined;

  try {
    const where = status ? { status: status as any } : {};
    const [disputes, total] = await Promise.all([
      prisma.dispute.findMany({
        where,
        include: {
          booking: {
            include: {
              product: { select: { id: true, title: true } },
              renter: { select: { id: true, name: true } },
              owner: { select: { id: true, name: true } },
            },
          },
          openedBy: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.dispute.count({ where }),
    ]);
    return successResponse({ disputes, pagination: getPaginationMeta(total, page, limit) });
  } catch (err) {
    console.error("[GET /admin/disputes]", err);
    return serverError();
  }
}
