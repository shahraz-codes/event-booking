"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserQRCodeReader } from "@zxing/browser";
import { decodePin } from "@/lib/pin-link";

export type QRScanResult =
  | { type: "token"; token: string }
  | { type: "pin"; bookingId: string; pin: string };

/**
 * Lets the customer authenticate on the booking-status page by scanning or
 * uploading the QR they received at booking time. The QR encodes the private
 * status URL — either …/booking-status?id=<bookingId>&pin=<base64url PIN>
 * (current, non-expiring) or …/booking-status?token=<magicLinkToken> (older
 * QRs). We decode it and hand the credentials back via `onScan`.
 */
export default function QRScanner({
  onScan,
}: {
  onScan: (result: QRScanResult) => void;
}) {
  const [mode, setMode] = useState<"idle" | "camera">("idle");
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  // Return type of decodeFromVideoDevice: a control object with .stop().
  const controlsRef = useRef<{ stop: () => void } | null>(null);

  // Pull credentials out of a decoded string (a full URL or a bare token).
  const extractCredentials = (text: string): QRScanResult | null => {
    const trimmed = text.trim();
    try {
      const url = new URL(trimmed);
      const id = url.searchParams.get("id");
      const pin = decodePin(url.searchParams.get("pin"));
      if (id && pin) return { type: "pin", bookingId: id, pin };
      const t = url.searchParams.get("token");
      if (t) return { type: "token", token: t };
      return null;
    } catch {
      /* not a URL — fall through */
    }
    // Bare token fallback (no spaces, reasonable length).
    if (trimmed && !/\s/.test(trimmed)) return { type: "token", token: trimmed };
    return null;
  };

  const stopCamera = () => {
    controlsRef.current?.stop();
    controlsRef.current = null;
  };

  useEffect(() => () => stopCamera(), []);

  const handleFile = async (file: File) => {
    setError(null);
    try {
      const url = URL.createObjectURL(file);
      const reader = new BrowserQRCodeReader();
      const result = await reader.decodeFromImageUrl(url);
      URL.revokeObjectURL(url);
      const creds = extractCredentials(result.getText());
      if (creds) onScan(creds);
      else setError("Couldn't read a valid booking QR from that image.");
    } catch {
      setError("Couldn't read a QR code in that image. Try a clearer photo.");
    }
  };

  const startCamera = async () => {
    setError(null);
    setMode("camera");
    try {
      const reader = new BrowserQRCodeReader();
      controlsRef.current = await reader.decodeFromVideoDevice(
        undefined,
        videoRef.current!,
        (result, _err, controls) => {
          if (result) {
            const creds = extractCredentials(result.getText());
            controls.stop();
            controlsRef.current = null;
            setMode("idle");
            if (creds) onScan(creds);
            else setError("That QR isn't a valid booking link.");
          }
        }
      );
    } catch {
      setError("Camera unavailable or permission denied. Upload the QR instead.");
      setMode("idle");
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <p className="mb-3 text-sm font-medium text-gray-800">
        Have your booking QR? Scan or upload it to open your booking.
      </p>

      {mode === "camera" ? (
        <div className="space-y-2">
          <video
            ref={videoRef}
            className="w-full rounded-lg bg-black"
            muted
            playsInline
          />
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setMode("idle");
            }}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            Stop camera
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={startCamera}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Scan with camera
          </button>
          <label className="cursor-pointer rounded-lg border border-brand-300 bg-white px-4 py-2 text-sm font-medium text-brand-800 hover:bg-brand-50">
            Upload QR image
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
