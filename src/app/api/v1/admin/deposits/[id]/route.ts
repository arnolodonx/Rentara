import {
  requireRole,
  successResponse,
  validationError,
  notFoundError,
  businessRuleError,
  serverError,
} from "@/lib/api-utils";
import { depositSettlementSchema } from "@/lib/validations";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/services/audit.service";
import { createNotification } from "@/services/notification.service";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireRole("ADMIN");
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = depositSettlementSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const deposit = await prisma.deposit.findUnique({
      where: { id: params.id },
      include: {
        booking: {
          include: {
            dispute: { select: { id: true, status: true } },
            product: { select: { title: true } },
          },
        },
      },
    });
    if (!deposit) return notFoundError("Data deposit tidak ditemukan.");

    if (
      deposit.booking.dispute &&
      ["OPEN", "UNDER_REVIEW"].includes(deposit.booking.dispute.status)
    ) {
      return businessRuleError(
        "UNRESOLVED_DISPUTE",
        "Settlement deposit ditahan selama sengketa masih berlangsung."
      );
    }

    if (!["HELD", "RELEASE_PENDING", "DISPUTED"].includes(deposit.status)) {
      return businessRuleError(
        "INVALID_DEPOSIT_STATUS",
        "Deposit ini sudah diselesaikan sebelumnya."
      );
    }

    const { action, deductedAmount = 0, reason } = parsed.data;
    if (action === "DEDUCT" && deductedAmount > deposit.amount) {
      return businessRuleError(
        "EXCEEDS_DEPOSIT",
        "Nominal pemotongan tidak boleh melebihi jumlah deposit."
      );
    }

    const now = new Date();
    const updated = await prisma.deposit.update({
      where: { id: params.id },
      data:
        action === "RELEASE"
          ? {
              status: "RELEASED",
              deductedAmount: 0,
              deductionReason: reason || "Simulasi pelepasan penuh deposit oleh admin",
              releasedAt: now,
            }
          : {
              status: "PARTIALLY_DEDUCTED",
              deductedAmount,
              deductionReason: reason,
              releasedAt: now,
            },
    });

    await createAuditLog(
      user!.id,
      action === "RELEASE" ? "DEPOSIT_SIMULATED_RELEASE" : "DEPOSIT_SIMULATED_DEDUCT",
      "Deposit",
      params.id,
      { deductedAmount: action === "RELEASE" ? 0 : deductedAmount, reason }
    );

    try {
      await createNotification({
        userId: deposit.booking.renterId,
        type: "SYSTEM",
        title:
          action === "RELEASE"
            ? "Simulasi Deposit Dilepas"
            : "Simulasi Pemotongan Deposit",
        message:
          action === "RELEASE"
            ? `Simulasi deposit untuk booking "${deposit.booking.product.title}" telah dilepas penuh.`
            : `Simulasi pemotongan deposit sebesar Rp${deductedAmount.toLocaleString("id-ID")} dicatat untuk "${deposit.booking.product.title}". Alasan: ${reason}`,
        link: `/bookings/${deposit.bookingId}`,
      });
    } catch {}

    return successResponse(updated);
  } catch (err) {
    console.error("[PATCH /admin/deposits/:id]", err);
    return serverError();
  }
}
