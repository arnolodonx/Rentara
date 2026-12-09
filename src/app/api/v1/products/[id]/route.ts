import { NextRequest } from "next/server";
import { successResponse, errorResponse, validationError, requireAuth, notFoundError, forbiddenError } from "@/lib/api-utils";
import { updateProductSchema } from "@/lib/validations";
import * as productService from "@/services/product.service";

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const product =
      (await productService.getProductById(params.id)) ??
      (await productService.getProductBySlug(params.id));
    if (!product) return notFoundError("Produk tidak ditemukan.");
    return successResponse(product);
  } catch (err) {
    console.error("GET /api/v1/products/[id] error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { user, error } = await requireAuth();
    if (error) return error;

    const body = await request.json();
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const product = await productService.updateProduct(params.id, user!.id, parsed.data);
    return successResponse(product);
  } catch (err: any) {
    if (err.message === "PRODUCT_NOT_FOUND") return notFoundError("Produk tidak ditemukan.");
    if (err.message === "FORBIDDEN") return forbiddenError("Anda bukan pemilik produk ini.");
    console.error("PATCH /api/v1/products/[id] error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
