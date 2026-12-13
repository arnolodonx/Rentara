import { NextRequest } from "next/server";
import {
  businessRuleError,
  notFoundError,
  requireAuth,
  serverError,
  successResponse,
  validationError,
} from "@/lib/api-utils";
import { startConversationSchema } from "@/lib/validations";
import { getOrCreateConversation } from "@/services/message.service";

export async function POST(request: NextRequest) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = startConversationSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const conversation = await getOrCreateConversation(
      user!.id,
      parsed.data.recipientId,
      parsed.data.productId
    );
    return successResponse({ id: conversation.id });
  } catch (err: any) {
    if (err.message === "CANNOT_MESSAGE_SELF") {
      return businessRuleError("CANNOT_MESSAGE_SELF", "Tidak dapat memulai percakapan dengan diri sendiri.");
    }
    if (err.message === "USER_NOT_FOUND") return notFoundError("Pengguna tidak ditemukan.");
    if (err.message === "PRODUCT_NOT_FOUND") return notFoundError("Produk tidak ditemukan.");
    console.error("[POST /api/v1/messages/start]", err);
    return serverError();
  }
}
