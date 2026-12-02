import { NextRequest } from "next/server";
import {
  getBookingByBookingId,
  getBookingByBookingIdWithSecret,
} from "@/services/booking.service";

export async function GET(request: NextRequest) {
  try {
    const url = request.nextUrl;
    const bookingIdParam = url.searchParams.get("bookingId");
    const secretCode = url.searchParams.get("secretCode");

    if (!bookingIdParam) {
      return Response.json(
        { success: false, error: "Booking ID is required" },
        { status: 400 }
      );
    }

    // bookingId + PIN → full access
    if (secretCode) {
      const booking = await getBookingByBookingIdWithSecret(
        bookingIdParam.toUpperCase(),
        secretCode.toUpperCase()
      );
      if (!booking) {
        return Response.json(
          { success: false, error: "Booking not found or invalid PIN" },
          { status: 404 }
        );
      }
      return Response.json({ success: true, data: booking, accessLevel: "full" });
    }

    // bookingId only → basic access
    const booking = await getBookingByBookingId(bookingIdParam.toUpperCase());
    if (!booking) {
      return Response.json(
        { success: false, error: "Booking not found" },
        { status: 404 }
      );
    }
    return Response.json({ success: true, data: booking, accessLevel: "basic" });
  } catch (error) {
    console.error("Get booking status error:", error);
    return Response.json(
      { success: false, error: "Failed to fetch booking status" },
      { status: 500 }
    );
  }
}
