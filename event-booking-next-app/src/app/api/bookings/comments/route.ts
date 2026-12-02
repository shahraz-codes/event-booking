import { NextRequest } from "next/server";
import {
  addCommentByBookingId,
  getCommentsByBookingId,
} from "@/services/booking.service";

function resolveAccess(params: {
  bookingId: string | null;
  secretCode: string | null;
}):
  | { ok: false; status: number; error: string }
  | { ok: true; bookingId: string; secretCode: string } {
  if (params.bookingId && params.secretCode) {
    return {
      ok: true,
      bookingId: params.bookingId,
      secretCode: params.secretCode,
    };
  }
  return {
    ok: false,
    status: 400,
    error: "Provide bookingId and PIN",
  };
}

export async function GET(request: NextRequest) {
  try {
    const access = resolveAccess({
      bookingId: request.nextUrl.searchParams.get("bookingId"),
      secretCode: request.nextUrl.searchParams.get("secretCode"),
    });
    if (!access.ok) {
      return Response.json(
        { success: false, error: access.error },
        { status: access.status }
      );
    }

    const comments = await getCommentsByBookingId(
      access.bookingId,
      access.secretCode
    );

    return Response.json({ success: true, data: comments });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch comments";
    console.error("Get comments error:", error);
    return Response.json({ success: false, error: message }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    if (!message) {
      return Response.json(
        { success: false, error: "Message is required" },
        { status: 400 }
      );
    }

    const access = resolveAccess({
      bookingId: typeof body?.bookingId === "string" ? body.bookingId : null,
      secretCode: typeof body?.secretCode === "string" ? body.secretCode : null,
    });
    if (!access.ok) {
      return Response.json(
        { success: false, error: access.error },
        { status: access.status }
      );
    }

    const comment = await addCommentByBookingId(
      access.bookingId,
      access.secretCode,
      message,
      "CUSTOMER"
    );

    return Response.json({ success: true, data: comment }, { status: 201 });
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Failed to add comment";
    console.error("Add comment error:", error);
    return Response.json({ success: false, error: msg }, { status: 400 });
  }
}
