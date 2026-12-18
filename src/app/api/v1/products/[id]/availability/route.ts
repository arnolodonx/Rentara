import { NextRequest } from "next/server";
import {
  businessRuleError,
  createdResponse,
  errorResponse,
  forbiddenError,
  notFoundError,
  requireAuth,
  successResponse,
  validationError,
} from "@/lib/api-utils";
import { availabilityBlockSchema } from "@/lib/validations";
import * as productService from "@/services/product.service";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const blocks = await productService.listAvailabilityBlocks(params.id);
    return successResponse(blocks);
  } catch (err) {
    console.error("GET /api/v1/products/[id]/availability error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const body = await request.json();
    const parsed = availabilityBlockSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const block = await productService.createAvailabilityBlock(
      params.id,
      user!.id,
      parsed.data
    );
    return createdResponse(block);
  } catch (err: any) {
    if (err.message === "PRODUCT_NOT_FOUND") {
      return notFoundError("Produk tidak ditemukan.");
    }
    if (err.message === "FORBIDDEN") {
      return forbiddenError("Anda bukan pemilik produk ini.");
    }
    if (err.message === "INVALID_DATE_RANGE") {
      return businessRuleError("INVALID_DATE_RANGE", "Tanggal selesai harus setelah tanggal mulai.");
    }
    console.error("POST /api/v1/products/[id]/availability error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
