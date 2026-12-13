import { NextRequest } from "next/server";
import {
  businessRuleError,
  createdResponse,
  forbiddenError,
  notFoundError,
  requireAuth,
  serverError,
  successResponse,
  validationError,
} from "@/lib/api-utils";
import { sendMessageSchema } from "@/lib/validations";
import * as messageService from "@/services/message.service";

export async function GET() {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const result = await messageService.listUserConversations(user!.id);
    return successResponse(result);
  } catch (err) {
    console.error("[GET /api/v1/messages]", err);
    return serverError();
  }
}

export async function POST(request: NextRequest) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = sendMessageSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const message = await messageService.sendMessage(user!.id, parsed.data);
    return createdResponse(message);
  } catch (err: any) {
    if (err.message === "CANNOT_MESSAGE_SELF") {
      return businessRuleError("CANNOT_MESSAGE_SELF", "Tidak dapat mengirim pesan ke diri sendiri.");
    }
    if (err.message === "USER_NOT_FOUND") return notFoundError("Penerima tidak ditemukan.");
    if (err.message === "PRODUCT_NOT_FOUND") return notFoundError("Produk tidak ditemukan.");
    if (err.message === "BOOKING_NOT_FOUND") return notFoundError("Booking tidak ditemukan.");
    if (err.message === "CONVERSATION_NOT_FOUND") return notFoundError("Percakapan tidak ditemukan.");
    if (err.message === "FORBIDDEN") return forbiddenError("Anda tidak memiliki akses ke percakapan ini.");
    console.error("[POST /api/v1/messages]", err);
    return serverError();
  }
}
