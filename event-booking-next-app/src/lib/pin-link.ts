// Builds the non-expiring private status link: /booking-status?id=<bookingId>&pin=<base64url PIN>.
// base64url is obfuscation only — anyone holding the link can read the PIN.

const PIN_PATTERN = /^[0-9A-F]{6}$/;

export function encodePin(pin: string): string {
  return btoa(pin.toUpperCase())
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function decodePin(encoded: string | null | undefined): string | null {
  if (!encoded) return null;
  try {
    const b64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const pin = atob(padded).toUpperCase();
    return PIN_PATTERN.test(pin) ? pin : null;
  } catch {
    return null;
  }
}

export function buildPinStatusPath(bookingId: string, pin: string): string {
  const sp = new URLSearchParams({ id: bookingId, pin: encodePin(pin) });
  return `/booking-status?${sp.toString()}`;
}

export function buildPinStatusUrl(bookingId: string, pin: string): string {
  const path = buildPinStatusPath(bookingId, pin);
  if (typeof window === "undefined") return path;
  return `${window.location.origin}${path}`;
}
