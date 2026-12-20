/** Where a notification should take the member when they click it. */
export function notificationLink(type: string): string | null {
  if (
    type.startsWith("booking_") ||
    type.startsWith("waitlist_") ||
    type === "class_reminder" ||
    type === "session_changed"
  ) {
    return "/app/bookings";
  }
  if (
    type.startsWith("payment_") ||
    type === "renewal_reminder" ||
    type === "subscription_expired" ||
    type === "membership_changed"
  ) {
    return "/app/billing";
  }
  if (type === "contact_message") return "/admin/messages";
  return null;
}

export function notificationIcon(type: string): string {
  if (type.startsWith("payment_")) return "💳";
  if (type === "renewal_reminder" || type === "subscription_expired" || type === "membership_changed") return "🎫";
  if (type === "class_reminder") return "⏰";
  if (type.startsWith("waitlist_")) return "🎟️";
  if (type.startsWith("booking_")) return "✅";
  if (type === "session_changed") return "📣";
  if (type === "contact_message") return "✉️";
  return "🔔";
}
