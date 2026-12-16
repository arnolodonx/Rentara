import { requireRole, successResponse, serverError } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { getPaginationMeta } from "@/lib/utils";

export async function GET(request: Request) {
  const { error } = await requireRole("ADMIN");
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "20", 10);
  const status = searchParams.get("status") || "PENDING";

  try {
    const where = status === "ALL" ? {} : { status: status as any };
    const [docs, total, unverifiedUsers] = await Promise.all([
      prisma.verificationDocument.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true, universityId: true, universityName: true, university: true, studentId: true } },
        },
        orderBy: { createdAt: "asc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.verificationDocument.count({ where }),
      status === "PENDING"
        ? prisma.user.findMany({
            where: {
              role: "USER",
              status: "PENDING_VERIFICATION",
              verificationDocuments: { none: { status: "PENDING" } },
            },
            select: {
              id: true,
              name: true,
              email: true,
              studentId: true,
              universityName: true,
              university: { select: { name: true } },
              createdAt: true,
            },
            orderBy: { createdAt: "desc" },
            take: 50,
          })
        : Promise.resolve([]),
    ]);

    return successResponse({
      verifications: docs,
      unverifiedUsers,
      pagination: getPaginationMeta(total, page, limit),
    });
  } catch (err) {
    console.error("[GET /admin/verifications]", err);
    return serverError();
  }
}
