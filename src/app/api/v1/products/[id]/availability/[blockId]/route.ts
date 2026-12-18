import { NextRequest } from "next/server";
import {
  errorResponse,
  forbiddenError,
  notFoundError,
  requireAuth,
  successResponse,
} from "@/lib/api-utils";
import * as productService from "@/services/product.service";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string; blockId: string } }
) {
  const { user, error } = await requireAuth();
  if (error) return error;

  try {
    const result = await productService.deleteAvailabilityBlock(
      params.id,
      params.blockId,
      user!.id
    );
    return successResponse(result);
  } catch (err: any) {
    if (err.message === "PRODUCT_NOT_FOUND") {
      return notFoundError("Produk tidak ditemukan.");
    }
    if (err.message === "BLOCK_NOT_FOUND") {
      return notFoundError("Blok jadwal tidak ditemukan.");
    }
    if (err.message === "FORBIDDEN") {
      return forbiddenError("Anda bukan pemilik produk ini.");
    }
    console.error("DELETE /api/v1/products/[id]/availability/[blockId] error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
