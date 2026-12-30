/**
 * Menormalkan nomor telepon Indonesia ke format digit lokal (08...).
 */
export function normalizeIndonesianPhone(raw?: string | null): string {
  if (!raw) return "";
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("62")) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

/**
 * Memastikan URL aman untuk dipakai di href/src (hanya path lokal atau http/https).
 */
export function isSafeUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Memotong teks panjang dengan ellipsis yang rapi tanpa memotong undefined/null.
 */
export function truncateText(text: string | null | undefined, maxLength: number): string {
  if (!text) return "";
  if (maxLength <= 0) return "";
  const clean = text.trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength).trimEnd()}…`;
}
