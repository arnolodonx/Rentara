import { requireRole, successResponse, serverError } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { getPaginationMeta } from "@/lib/utils";
import { PaymentStatus, Prisma } from "@prisma/client";

export async function GET(request: Request) {
  const { error } = await requireRole("ADMIN");
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "20", 10)));
  const status = searchParams.get("status") || undefined;

  try {
    const where: Prisma.PaymentWhereInput = {};
    if (status && status !== "ALL") {
      where.status = status as PaymentStatus;
    }

    const [payments, total, deposits, paidAgg, refundedAgg, heldDepositAgg] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: {
          booking: {
            select: {
              id: true,
              bookingCode: true,
              status: true,
              product: { select: { id: true, title: true } },
              renter: { select: { id: true, name: true, email: true } },
              owner: { select: { id: true, name: true, email: true } },
            },
          },
          events: { orderBy: { createdAt: "asc" } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.payment.count({ where }),
      prisma.deposit.findMany({
        include: {
          booking: {
            select: {
              id: true,
              bookingCode: true,
              status: true,
              product: { select: { id: true, title: true } },
              renter: { select: { id: true, name: true } },
              owner: { select: { id: true, name: true } },
            },
          },
        },
        orderBy: { updatedAt: "desc" },
        take: 25,
      }),
      prisma.payment.aggregate({
        where: { status: "PAID" },
        _sum: { amount: true },
        _count: true,
      }),
      prisma.payment.aggregate({
        where: { status: "REFUNDED" },
        _sum: { refundAmount: true },
        _count: true,
      }),
      prisma.deposit.aggregate({
        where: { status: { in: ["HELD", "DISPUTED"] } },
        _sum: { amount: true },
        _count: true,
      }),
    ]);

    return successResponse({
      payments,
      deposits,
      summary: {
        simulatedPaidTotal: paidAgg._sum.amount || 0,
        simulatedPaidCount: paidAgg._count,
        simulatedRefundTotal: refundedAgg._sum.refundAmount || 0,
        simulatedRefundCount: refundedAgg._count,
        simulatedHeldDepositTotal: heldDepositAgg._sum.amount || 0,
        simulatedHeldDepositCount: heldDepositAgg._count,
      },
      pagination: getPaginationMeta(total, page, limit),
    });
  } catch (err) {
    console.error("[GET /admin/payments]", err);
    return serverError();
  }
}
