import { requireRole } from "@/lib/api-utils";
import { successResponse, serverError } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { error } = await requireRole("ADMIN");
  if (error) return error;

  try {
    const [
      totalUsers, totalProducts, totalBookings, totalDisputes,
      activeUsers, activeProducts, pendingVerifications,
      openDisputes, recentBookings,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.product.count(),
      prisma.booking.count(),
      prisma.dispute.count(),
      prisma.user.count({ where: { status: "ACTIVE" } }),
      prisma.product.count({ where: { status: "ACTIVE" } }),
      prisma.verificationDocument.count({ where: { status: "PENDING" } }),
      prisma.dispute.count({ where: { status: { in: ["OPEN", "UNDER_REVIEW"] } } }),
      prisma.booking.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          product: { select: { title: true } },
          renter: { select: { name: true } },
        },
      }),
    ]);

    return successResponse({
      stats: {
        totalUsers, totalProducts, totalBookings, totalDisputes,
        activeUsers, activeProducts, pendingVerifications, openDisputes,
      },
      recentBookings,
    });
  } catch (err) {
    console.error("[GET /admin/stats]", err);
    return serverError();
  }
}
