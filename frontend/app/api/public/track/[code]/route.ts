import { NextResponse } from "next/server";

import { ApiError, apiFetch } from "../../../../../lib/api";
import { visitorHeaders } from "../../../../../lib/server/visitor";

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json(
    { code, message, details: {} },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

// Public door: looks up one delivery by its tracking code. No cookies are
// sent and nobody is signed in. Django returns only safe fields.
export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  if (code.length === 0 || code.length > 40) {
    return errorResponse(
      "not_found",
      "We could not find a delivery with that code.",
      404,
    );
  }

  try {
    const data = await apiFetch<unknown>(
      `/public/track/${encodeURIComponent(code)}/`,
      { headers: visitorHeaders(request) },
    );
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof ApiError) {
      return errorResponse(
        error.code,
        error.message,
        error.status === 0 ? 502 : error.status,
      );
    }
    return errorResponse(
      "unknown_error",
      "Something went wrong. Please try again.",
      500,
    );
  }
}