import { requireRole, successResponse, serverError } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { getPaginationMeta } from "@/lib/utils";

export async function GET(request: Request) {
  const { error } = await requireRole("ADMIN");
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "50", 10);
  const entityType = searchParams.get("entityType") || undefined;
  const actorId = searchParams.get("actorId") || undefined;

  try {
    const where: any = {};
    if (entityType) where.entityType = entityType;
    if (actorId) where.actorId = actorId;

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        include: { actor: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.auditLog.count({ where }),
    ]);
    return successResponse({ logs, pagination: getPaginationMeta(total, page, limit) });
  } catch (err) {
    console.error("[GET /admin/audit-logs]", err);
    return serverError();
  }
}
