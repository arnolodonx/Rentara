import { NextRequest } from "next/server";
import { successResponse, createdResponse, errorResponse, validationError, requireAuth, requireActiveUser } from "@/lib/api-utils";
import { searchSchema, createProductSchema } from "@/lib/validations";
import * as productService from "@/services/product.service";
import { getPaginationMeta } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const params = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = searchSchema.safeParse(params);
    if (!parsed.success) return validationError(parsed.error);

    const { products, total } = await productService.listProducts(parsed.data);
    const pagination = getPaginationMeta(total, parsed.data.page, parsed.data.limit);

    return successResponse({ products, pagination });
  } catch (err) {
    console.error("GET /api/v1/products error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user, error } = await requireActiveUser();
    if (error) return error;

    const body = await request.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const product = await productService.createProduct(user!.id, parsed.data);
    return createdResponse(product);
  } catch (err: any) {
    console.error("POST /api/v1/products error:", err);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
