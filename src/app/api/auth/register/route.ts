import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validations";
import {
  businessRuleError,
  createdResponse,
  errorResponse,
  validationError,
} from "@/lib/api-utils";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);

    const { name, email, password, phone, universityId, studentId } = parsed.data;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return errorResponse("EMAIL_EXISTS", "Email sudah terdaftar.", 409);
    }

    if (universityId) {
      const university = await prisma.university.findUnique({
        where: { id: universityId },
        select: { id: true },
      });
      if (!university) {
        return businessRuleError("INVALID_UNIVERSITY", "Perguruan tinggi tidak ditemukan.");
      }
    }

    const passwordHash = await hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        phone: phone || null,
        universityId: universityId || null,
        studentId: studentId || null,
        status: "PENDING_VERIFICATION",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        universityId: true,
        studentId: true,
        createdAt: true,
      },
    });

    return createdResponse(user);
  } catch (error) {
    console.error("Registration error:", error);
    return errorResponse("SERVER_ERROR", "Terjadi kesalahan server.", 500);
  }
}
