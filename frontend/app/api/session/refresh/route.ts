import { NextRequest, NextResponse } from "next/server";

import { apiFetch } from "../../../../lib/api";
import {
  REFRESH_COOKIE,
  clearAuthCookies,
  setAuthCookies,
} from "../../../../lib/server/cookies";

// Only these pages may be opened after a renewal.
// This stops "open redirect" tricks with our link.
const ALLOWED_NEXT = ["/dispatch", "/driver"];

export async function GET(request: NextRequest) {
  const requested = request.nextUrl.searchParams.get("next") ?? "";
  const next = ALLOWED_NEXT.includes(requested) ? requested : "/login";
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;

  function toLogin() {
    const response = NextResponse.redirect(new URL("/login", request.url));
    clearAuthCookies(response);
    return response;
  }

  if (!refresh) return toLogin();

  try {
    const tokens = await apiFetch<{ access: string; refresh?: string }>(
      "/auth/refresh/",
      { method: "POST", body: { refresh } },
    );
    // Check that the new token really works (for example the account
    // may have been switched off since). This also prevents redirect loops.
    await apiFetch("/auth/me/", { token: tokens.access });

    const response = NextResponse.redirect(new URL(next, request.url));
    // Django may send a new refresh token too. Keep it if it does.
    setAuthCookies(response, tokens.access, tokens.refresh);
    return response;
  } catch {
    return toLogin();
  }
}