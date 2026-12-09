import {
  requireAuth,
  successResponse,
  createdResponse,
  serverError,
  businessRuleError,
  forbiddenError,
  notFoundError,
} from "@/lib/api-utils";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { prisma } from "@/lib/prisma";

const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireAuth();
  if (error) return error;

  const product = await prisma.product.findUnique({ where: { id: params.id } });
  if (!product) return notFoundError("Produk tidak ditemukan.");
  if (product.ownerId !== user!.id) return forbiddenError("Anda bukan pemilik produk ini.");

  const imageCount = await prisma.productImage.count({ where: { productId: params.id } });
  if (imageCount >= 5) return businessRuleError("MAX_IMAGES", "Produk sudah memiliki 5 foto (maksimal).");

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) return businessRuleError("NO_FILE", "File tidak ditemukan.");
    if (!ALLOWED_TYPES.includes(file.type)) return businessRuleError("INVALID_TYPE", "Format file tidak didukung. Gunakan JPEG, PNG, atau WebP.");
    if (file.size > MAX_SIZE) return businessRuleError("FILE_TOO_LARGE", "Ukuran file maksimal 5MB.");

    const uploadDir = (process.env.UPLOAD_DIR || "uploads").replace(/^\.?\//, "");
    const dir = join(process.cwd(), "public", uploadDir, params.id);
    await mkdir(dir, { recursive: true });

    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const filePath = join(dir, filename);

    const arrayBuffer = await file.arrayBuffer();
    await writeFile(filePath, Buffer.from(arrayBuffer));

    const storageKey = `${uploadDir}/${params.id}/${filename}`;
    const url = `/${storageKey}`;

    const image = await prisma.productImage.create({
      data: {
        productId: params.id,
        storageKey,
        url,
        sortOrder: imageCount,
      },
    });

    return createdResponse(image);
  } catch (err) {
    console.error("[POST /products/:id/images]", err);
    return serverError();
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { user, error } = await requireAuth();
  if (error) return error;

  const product = await prisma.product.findUnique({ where: { id: params.id } });
  if (!product) return notFoundError("Produk tidak ditemukan.");
  if (product.ownerId !== user!.id) return forbiddenError();

  try {
    const { imageId } = await request.json();
    if (!imageId) return businessRuleError("NO_IMAGE_ID", "ID gambar diperlukan.");

    const image = await prisma.productImage.findFirst({ where: { id: imageId, productId: params.id } });
    if (!image) return notFoundError("Gambar tidak ditemukan.");

    await prisma.productImage.delete({ where: { id: imageId } });

    return successResponse({ deleted: true });
  } catch (err) {
    console.error("[DELETE /products/:id/images]", err);
    return serverError();
  }
}
