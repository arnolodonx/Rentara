import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export async function createAuditLog(
  actorId: string,
  action: string,
  entityType: string,
  entityId: string,
  metadata?: Record<string, any>,
  ipAddress?: string
) {
  return prisma.auditLog.create({
    data: { actorId, action, entityType, entityId, metadata: metadata ?? undefined, ipAddress },
  });
}

export async function getAuditLogs(params: {
  page?: number;
  limit?: number;
  entityType?: string;
  actorId?: string;
}) {
  const { page = 1, limit = 50, entityType, actorId } = params;
  const where: Prisma.AuditLogWhereInput = {};
  if (entityType) where.entityType = entityType;
  if (actorId) where.actorId = actorId;

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: { actor: { select: { id: true, name: true, email: true, role: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { logs, total };
}
