import {
  requireRole,
  successResponse,
  validationError,
  serverError,
  notFoundError,
  forbiddenError,
} from "@/lib/api-utils";
import { listUsers } from "@/services/user.service";
import { getPaginationMeta } from "@/lib/utils";
import { createAuditLog } from "@/services/audit.service";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

export async function GET(request: Request) {
  const { user, error } = await requireRole("ADMIN");
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "20", 10);
  const search = searchParams.get("search") || undefined;
  const role = searchParams.get("role") || undefined;
  const status = searchParams.get("status") || undefined;

  try {
    const { users, total } = await listUsers({ page, limit, search, role, status });
    return successResponse({ users, pagination: getPaginationMeta(total, page, limit) });
  } catch (err) {
    console.error("[GET /admin/users]", err);
    return serverError();
  }
}

const updateUserStatusSchema = z.object({
  status: z.enum(["ACTIVE", "SUSPENDED", "DEACTIVATED"]),
  note: z.string().max(500).optional(),
  userId: z.string().cuid(),
});

export async function PATCH(request: Request) {
  const { user, error } = await requireRole("ADMIN");
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = updateUserStatusSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const { userId, status, note } = parsed.data;

    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) return notFoundError("Pengguna tidak ditemukan.");
    if (target.role === "ADMIN") return forbiddenError("Tidak bisa mengubah status admin lain.");

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { status },
      select: { id: true, name: true, email: true, status: true, role: true },
    });

    await createAuditLog(user!.id, `USER_STATUS_CHANGED_${status}`, "User", userId, { note, previousStatus: target.status });

    return successResponse(updated);
  } catch (err) {
    console.error("[PATCH /admin/users]", err);
    return serverError();
  }
}
