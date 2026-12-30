export const NOTIFICATIONS_UPDATED_EVENT = "rentara:notifications-updated";

export interface NotificationsUpdatedDetail {
  unreadCount?: number;
}

/**
 * Broadcasts notification read/delete changes so Navbar and Sidebar badges
 * synchronize immediately without waiting for the next polling tick.
 */
export function emitNotificationsUpdated(detail: NotificationsUpdatedDetail = {}): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<NotificationsUpdatedDetail>(NOTIFICATIONS_UPDATED_EVENT, {
      detail,
    })
  );
}

/**
 * Returns the remaining notifications after deleting a single item by its ID,
 * ensuring other items stay untouched.
 */
export function removeNotificationById<T extends { id: string }>(
  items: T[],
  deletedId: string
): T[] {
  return items.filter((item) => item.id !== deletedId);
}
