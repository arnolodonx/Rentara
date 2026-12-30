export const APP_CONFIG = {
  name: "Rentara",
  defaultPageSize: 12,
  maxPageSize: 50,
  maxAvatarBytes: 2 * 1024 * 1024,
  maxProductImageBytes: 5 * 1024 * 1024,
  notificationPollIntervalMs: 30_000,
} as const;

export const ALLOWED_IMAGE_MIMES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export function clampPageSize(limit: number): number {
  if (!Number.isFinite(limit) || limit <= 0) return APP_CONFIG.defaultPageSize;
  return Math.min(Math.floor(limit), APP_CONFIG.maxPageSize);
}
