import { NextRequest, NextResponse } from "next/server";

import { apiFetch } from "../../../../lib/api";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "../../../../lib/server/cookies";

// Tell Django to cancel the long ticket. A slow or sleeping server must never
// stop the person from signing out, so we wait 4 seconds at most.
async function cancelTicket(refresh: string) {
  try {
    await Promise.race([
      apiFetch("/auth/logout/", { method: "POST", body: { refresh } }),
      new Promise((resolve) => setTimeout(resolve, 4000)),
    ]);
  } catch {
    // Ignore it. The cookies are removed below either way.
  }
}

export async function POST(request: NextRequest) {
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  if (refresh) await cancelTicket(refresh);

  const response = NextResponse.json({ ok: true });
  // maxAge 0 tells the browser to delete the cookie now.
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) {
    response.cookies.set(name, "", { httpOnly: true, path: "/", maxAge: 0 });
  }
  return response;
}