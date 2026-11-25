import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

import {
  callBackend,
  refreshAccessToken,
} from "../../../../lib/server/backend";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  clearAuthCookies,
  setAuthCookies,
} from "../../../../lib/server/cookies";

// The browser may reach only these parts of the API through this pipe.
const ALLOWED_FIRST_SEGMENTS = new Set(["jobs", "drivers", "driver", "team", "reports"]);
// Plus these exact addresses. Nothing else under "auth" is reachable.
const ALLOWED_EXACT_PATHS = new Set(["auth/invitations", "auth/change-password"]);
const SAFE_SEGMENT = /^[A-Za-z0-9_-]+$/;

function problem(status: number, code: string, message: string) {
  return NextResponse.json({ code, message, details: {} }, { status });
}

// The backend is off or waking up. The person is still signed in, so we
// keep their cookies and just say so.
function unavailable() {
  return problem(502, "network_error", "Cannot reach the server.");
}

function signedOut() {
  const reply = problem(401, "not_authenticated", "Please sign in again.");
  clearAuthCookies(reply);
  return reply;
}

async function handle(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;

  if (
    path.length === 0 ||
    !(ALLOWED_FIRST_SEGMENTS.has(path[0]) || ALLOWED_EXACT_PATHS.has(path.join("/"))) ||
    !path.every((segment) => SAFE_SEGMENT.test(segment))
  ) {
    return problem(404, "not_found", "Not found.");
  }

  let body: string | undefined;
  if (request.method === "POST") {
    if (!request.headers.get("content-type")?.includes("application/json")) {
      return problem(415, "unsupported_media_type", "Send the data as JSON.");
    }
    body = await request.text();
  }

  // Django's addresses always end with a slash.
  const backendPath = `/${path.join("/")}/${request.nextUrl.search}`;

  const cookieStore = await cookies();
  let access = cookieStore.get(ACCESS_COOKIE)?.value;
  const refresh = cookieStore.get(REFRESH_COOKIE)?.value;
  let renewed = false;

  // No access cookie (it expired) but we still hold a refresh cookie.
  if (!access && refresh) {
    const result = await refreshAccessToken(refresh);
    if (result.kind === "unavailable") return unavailable();
    if (result.kind === "ok") {
      access = result.access;
      renewed = true;
    }
  }
  if (!access) return signedOut();

  let reply = await callBackend(backendPath, {
    method: request.method,
    body,
    token: access,
  });

  // The access token was rejected: renew once and retry once.
  if (reply.status === 401 && refresh && !renewed) {
    const result = await refreshAccessToken(refresh);
    if (result.kind === "unavailable") return unavailable();
    if (result.kind === "ok") {
      access = result.access;
      renewed = true;
      reply = await callBackend(backendPath, {
        method: request.method,
        body,
        token: access,
      });
    }
  }

  if (reply.status === 401) return signedOut();

  const response = new NextResponse(
    reply.status === 204 || reply.status === 304 ? null : reply.body,
    { status: reply.status, headers: { "Content-Type": reply.contentType } },
  );
  if (renewed) setAuthCookies(response, access);
  return response;
}

export const GET = handle;
export const POST = handle;