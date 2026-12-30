export type BookingStatusKey =
  | "PENDING_OWNER"
  | "REJECTED"
  | "AWAITING_PAYMENT"
  | "CONFIRMED"
  | "READY_FOR_HANDOVER"
  | "ON_RENTAL"
  | "RETURN_PENDING"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED"
  | "DISPUTED";

/** Statuses that block calendar availability and prevent overlapping bookings. */
export const ACTIVE_BOOKING_STATUSES: BookingStatusKey[] = [
  "PENDING_OWNER",
  "AWAITING_PAYMENT",
  "CONFIRMED",
  "READY_FOR_HANDOVER",
  "ON_RENTAL",
  "RETURN_PENDING",
  "DISPUTED",
];

/** Final booking statuses that no longer transition further. */
export const TERMINAL_BOOKING_STATUSES: BookingStatusKey[] = [
  "REJECTED",
  "COMPLETED",
  "CANCELLED",
  "EXPIRED",
];

/** Statuses where a renter or owner can still cancel before handover. */
export const CANCELLABLE_BOOKING_STATUSES: BookingStatusKey[] = [
  "PENDING_OWNER",
  "AWAITING_PAYMENT",
  "CONFIRMED",
];

export function isActiveBookingStatus(status: BookingStatusKey): boolean {
  return ACTIVE_BOOKING_STATUSES.includes(status);
}

export function isTerminalBookingStatus(status: BookingStatusKey): boolean {
  return TERMINAL_BOOKING_STATUSES.includes(status);
}

export function canCancelBookingStatus(status: BookingStatusKey): boolean {
  return CANCELLABLE_BOOKING_STATUSES.includes(status);
}
