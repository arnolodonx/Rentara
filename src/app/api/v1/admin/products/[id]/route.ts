import {
  requireRole,
  successResponse,
  validationError,
  notFoundError,
  serverError,
} from "@/lib/api-utils";
import { moderationActionSchema } from "@/lib/validations";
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
    const parsed = moderationActionSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const product = await prisma.product.findUnique({
      where: { id: params.id },
      include: { owner: true },
    });
    if (!product) return notFoundError("Produk tidak ditemukan.");

    const { status, moderationNote } = parsed.data;

    const updated = await prisma.product.update({
      where: { id: params.id },
      data: { status, moderationNote },
    });

    await createNotification(
      product.ownerId,
      "PRODUCT_MODERATED",
      "Status Produk Diperbarui",
      `Produk "${product.title}" telah diperbarui ke status ${status}${moderationNote ? `. Catatan: ${moderationNote}` : ""}.`,
    );

    await createAuditLog(user!.id, `PRODUCT_MODERATED_${status}`, "Product", params.id, { moderationNote });

    return successResponse(updated);
  } catch (err) {
    console.error("[PATCH /admin/products/:id]", err);
    return serverError();
  }
}
