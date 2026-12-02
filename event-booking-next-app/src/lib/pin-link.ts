// Builds the non-expiring private status link: /booking-status?key=<base64url("bookingId:PIN")>.
// base64url is obfuscation only — anyone holding the link can read the PIN.

const PIN_PATTERN = /^[0-9A-F]{6}$/;

export interface BookingKey {
  bookingId: string;
  pin: string;
}

export function encodeBookingKey(bookingId: string, pin: string): string {
  return btoa(`${bookingId.toUpperCase()}:${pin.toUpperCase()}`)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function decodeBookingKey(key: string | null | undefined): BookingKey | null {
  if (!key) return null;
  try {
    const b64 = key.trim().replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const decoded = atob(padded);
    const sep = decoded.lastIndexOf(":");
    if (sep <= 0) return null;
    const bookingId = decoded.slice(0, sep).trim().toUpperCase();
    const pin = decoded.slice(sep + 1).trim().toUpperCase();
    if (!bookingId || !PIN_PATTERN.test(pin)) return null;
    return { bookingId, pin };
  } catch {
    return null;
  }
}

export function buildBookingKeyPath(bookingId: string, pin: string): string {
  const sp = new URLSearchParams({ key: encodeBookingKey(bookingId, pin) });
  return `/booking-status?${sp.toString()}`;
}

export function buildBookingKeyUrl(bookingId: string, pin: string): string {
  const path = buildBookingKeyPath(bookingId, pin);
  if (typeof window === "undefined") return path;
  return `${window.location.origin}${path}`;
}
