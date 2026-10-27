import { NextResponse } from "next/server";

import { ACCESS_COOKIE, REFRESH_COOKIE } from "../../../../lib/server/cookies";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  // maxAge 0 tells the browser to delete the cookie now.
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) {
    response.cookies.set(name, "", { httpOnly: true, path: "/", maxAge: 0 });
  }
  return response;
}