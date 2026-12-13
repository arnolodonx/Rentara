import {
  forbiddenError,
  notFoundError,
  requireAuth,
  serverError,
  successResponse,
} from "@/lib/api-utils";
import { getConversationMessages } from "@/services/message.service";

export async function GET(
  _request: Request,
  { params }: { params: { conversationId: string } }
) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const result = await getConversationMessages(params.conversationId, user!.id);
    return successResponse(result);
  } catch (err: any) {
    if (err.message === "CONVERSATION_NOT_FOUND") {
      return notFoundError("Percakapan tidak ditemukan.");
    }
    if (err.message === "FORBIDDEN") {
      return forbiddenError("Anda tidak memiliki akses ke percakapan ini.");
    }
    console.error("[GET /api/v1/messages/:conversationId]", err);
    return serverError();
  }
}
