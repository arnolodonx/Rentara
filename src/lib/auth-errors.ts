export type LoginErrorCode =
  | "DATABASE_UNAVAILABLE"
  | "ACCOUNT_SUSPENDED"
  | "ACCOUNT_DEACTIVATED"
  | "INVALID_CREDENTIALS"
  | "UNKNOWN";

export const LOGIN_ERROR_MESSAGES: Record<LoginErrorCode, string> = {
  DATABASE_UNAVAILABLE:
    "Tidak dapat terhubung ke server database. Pastikan PostgreSQL sedang berjalan lalu coba lagi.",
  ACCOUNT_SUSPENDED:
    "Akun Anda sedang ditangguhkan. Hubungi admin Rentara untuk informasi lebih lanjut.",
  ACCOUNT_DEACTIVATED:
    "Akun Anda telah dinonaktifkan. Hubungi admin Rentara jika ini adalah kesalahan.",
  INVALID_CREDENTIALS:
    "Email atau password salah. Pastikan huruf besar/kecil dan karakter sesuai.",
  UNKNOWN: "Terjadi kesalahan saat masuk. Silakan coba lagi.",
};

/**
 * Mengembalikan pesan error login berbahasa Indonesia berdasarkan kode dari Auth.js.
 */
export function resolveLoginErrorMessage(code?: string | null): string {
  if (!code) return LOGIN_ERROR_MESSAGES.INVALID_CREDENTIALS;
  if (code in LOGIN_ERROR_MESSAGES) {
    return LOGIN_ERROR_MESSAGES[code as LoginErrorCode];
  }
  if (code === "CredentialsSignin" || code === "credentials") {
    return LOGIN_ERROR_MESSAGES.INVALID_CREDENTIALS;
  }
  return LOGIN_ERROR_MESSAGES.INVALID_CREDENTIALS;
}
