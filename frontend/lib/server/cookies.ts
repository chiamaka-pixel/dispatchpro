import type { NextResponse } from "next/server";

// Names and lifetimes of the login cookies.
// They match the token lifetimes in the backend (30 minutes and 7 days).

export const ACCESS_COOKIE = "dp_access";
export const REFRESH_COOKIE = "dp_refresh";

export const ACCESS_MAX_AGE = 60 * 30;
export const REFRESH_MAX_AGE = 60 * 60 * 24 * 7;

// httpOnly: JavaScript on the page cannot read the cookies.
// secure: only over HTTPS (not on localhost).
// sameSite lax: other websites cannot send them with a form post.
const baseOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export function setAuthCookies(
  response: NextResponse,
  access: string,
  refresh?: string,
) {
  response.cookies.set(ACCESS_COOKIE, access, {
    ...baseOptions,
    maxAge: ACCESS_MAX_AGE,
  });
  if (refresh) {
    response.cookies.set(REFRESH_COOKIE, refresh, {
      ...baseOptions,
      maxAge: REFRESH_MAX_AGE,
    });
  }
}

export function clearAuthCookies(response: NextResponse) {
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) {
    response.cookies.set(name, "", { ...baseOptions, maxAge: 0 });
  }
}