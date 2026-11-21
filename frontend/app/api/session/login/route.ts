import { NextResponse } from "next/server";

import { ApiError, apiFetch, type LoginTokens } from "../../../../lib/api";
import { homePathForRole, type Role } from "../../../../lib/roles";
import {
  ACCESS_COOKIE,
  ACCESS_MAX_AGE,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
} from "../../../../lib/server/cookies";
import { visitorHeaders } from "../../../../lib/server/visitor";

function isCredentials(
  value: unknown,
): value is { email: string; password: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Record<string, unknown>).email === "string" &&
    typeof (value as Record<string, unknown>).password === "string"
  );
}

function errorResponse(
  code: string,
  message: string,
  status: number,
  details: Record<string, unknown> = {},
) {
  return NextResponse.json({ code, message, details }, { status });
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!isCredentials(body)) {
    return errorResponse(
      "validation_error",
      "Email and password are required.",
      400,
    );
  }

  try {
    const tokens = await apiFetch<LoginTokens>("/auth/login/", {
      method: "POST",
      body: { email: body.email, password: body.password },
      headers: visitorHeaders(request),
    });
    const me = await apiFetch<{ role: Role }>("/auth/me/", {
      token: tokens.access,
    });

    const redirectTo = homePathForRole(me.role);
    if (!redirectTo) {
      // Do not store any cookie for an account that has no area yet.
      return errorResponse(
        "no_access_area",
        "This account type cannot use the web app yet.",
        403,
      );
    }

    const response = NextResponse.json({ role: me.role, redirectTo });
    // httpOnly: JavaScript on the page cannot read these cookies.
    // secure: only over HTTPS (not on localhost).
    // sameSite lax: other websites cannot send them with a form post.
    const options = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
    };
    response.cookies.set(ACCESS_COOKIE, tokens.access, {
      ...options,
      maxAge: ACCESS_MAX_AGE,
    });
    response.cookies.set(REFRESH_COOKIE, tokens.refresh, {
      ...options,
      maxAge: REFRESH_MAX_AGE,
    });
    return response;
  } catch (error) {
    if (error instanceof ApiError) {
      // Pass on the code and message, never the tokens.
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