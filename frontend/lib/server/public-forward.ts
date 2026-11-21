import { NextResponse } from "next/server";

import { ApiError, apiFetch } from "../api";
import { visitorHeaders } from "./visitor";

function errorResponse(
  code: string,
  message: string,
  status: number,
  details: Record<string, unknown> = {},
) {
  return NextResponse.json({ code, message, details }, { status });
}

// Used by the public doors (accept invite, forgot password, reset password).
// It sends only the fields we name, as text, to Django. It sets no cookies
// and signs nobody in.
export async function forwardPublic(
  request: Request,
  djangoPath: string,
  fields: readonly string[],
) {
  const body: unknown = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return errorResponse(
      "validation_error",
      "Please fill in the form and try again.",
      400,
    );
  }

  const source = body as Record<string, unknown>;
  const clean: Record<string, string> = {};
  for (const field of fields) {
    const value = source[field];
    if (typeof value === "string") clean[field] = value;
  }

  try {
    const data = await apiFetch<unknown>(djangoPath, {
      method: "POST",
      body: clean,
      headers: visitorHeaders(request),
    });
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof ApiError) {
      return errorResponse(
        error.code,
        error.message,
        error.status === 0 ? 502 : error.status,
        error.details,
      );
    }
    return errorResponse(
      "unknown_error",
      "Something went wrong. Please try again.",
      500,
    );
  }
}