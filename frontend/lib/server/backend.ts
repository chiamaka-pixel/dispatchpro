// Server-side helper to call Django. Never used in the browser.
const API_URL = process.env.NEXT_PUBLIC_API_URL;

export type BackendReply = {
  status: number;
  body: string;
  contentType: string;
};

function problem(status: number, code: string, message: string): BackendReply {
  return {
    status,
    body: JSON.stringify({ code, message, details: {} }),
    contentType: "application/json",
  };
}

export async function callBackend(
  path: string,
  init: { method: string; body?: string; token?: string },
): Promise<BackendReply> {
  if (!API_URL) {
    return problem(500, "config_error", "The server is not set up correctly.");
  }
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: init.method,
      headers: {
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
      },
      body: init.body,
      cache: "no-store",
    });
    return {
      status: response.status,
      body: await response.text(),
      contentType: response.headers.get("content-type") ?? "application/json",
    };
  } catch {
    return problem(502, "network_error", "Cannot reach the server.");
  }
}

// Asks Django for a new access token. Returns null if the refresh token is
// no longer good.
export async function refreshAccessToken(
  refresh: string,
): Promise<string | null> {
  const reply = await callBackend("/auth/refresh/", {
    method: "POST",
    body: JSON.stringify({ refresh }),
  });
  if (reply.status !== 200) return null;
  try {
    const data = JSON.parse(reply.body) as { access?: string };
    return data.access ?? null;
  } catch {
    return null;
  }
}