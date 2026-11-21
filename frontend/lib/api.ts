// The one place that talks to a backend.
// Pages and components never call fetch directly (see ARCHITECTURE.md).

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export class ApiError extends Error {
  status: number;
  code: string;
  details: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  token?: string;
  // Default is the Django API address. Use "" to call our own Next.js server.
  baseUrl?: string;
  // Extra headers (our server uses this to pass on the visitor address).
  headers?: Record<string, string>;
};

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const baseUrl = options.baseUrl ?? API_URL;
  if (baseUrl === undefined) {
    throw new ApiError(
      0,
      "config_error",
      "The API address is not set. Add NEXT_PUBLIC_API_URL to frontend/.env.local and restart the frontend.",
    );
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.headers) Object.assign(headers, options.headers);

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(
      0,
      "network_error",
      "Cannot reach the server. Check your internet and try again.",
    );
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // The server sent no JSON body. That is fine for some responses.
  }

  if (!response.ok) {
    const body = isRecord(data) ? data : {};
    throw new ApiError(
      response.status,
      typeof body.code === "string" ? body.code : "unknown_error",
      typeof body.message === "string"
        ? body.message
        : "Something went wrong. Please try again.",
      isRecord(body.details) ? body.details : {},
    );
  }

  return data as T;
}

// What Django returns for a login. Used only on the server.
export type LoginTokens = { access: string; refresh: string };

// What our own Next.js "front desk" returns to the browser.
export type LoginResult = { role: string; redirectTo: string };

// The browser talks to our Next.js server, never to Django directly.
// The tokens stay in httpOnly cookies that JavaScript cannot read.
export function login(email: string, password: string): Promise<LoginResult> {
  return apiFetch<LoginResult>("/api/session/login", {
    method: "POST",
    body: { email, password },
    baseUrl: "",
  });
}

export function logout(): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>("/api/session/logout", {
    method: "POST",
    baseUrl: "",
  });
}

// Public doors: no sign-in needed. They talk to our own Next.js server.
export type InvitationInfo = {
  email: string;
  role: string;
  company_name: string;
};

export function lookupInvitation(token: string): Promise<InvitationInfo> {
  return apiFetch<InvitationInfo>("/api/public/invitation/lookup", {
    method: "POST",
    body: { token },
    baseUrl: "",
  });
}

export type AcceptInvitationInput = {
  token: string;
  full_name: string;
  phone: string;
  password: string;
};

export function acceptInvitation(
  input: AcceptInvitationInput,
): Promise<{ email: string; role: string }> {
  return apiFetch<{ email: string; role: string }>(
    "/api/public/invitation/accept",
    { method: "POST", body: input, baseUrl: "" },
  );
}

export function requestPasswordReset(
  email: string,
): Promise<{ message: string }> {
  return apiFetch<{ message: string }>("/api/public/password-reset", {
    method: "POST",
    body: { email },
    baseUrl: "",
  });
}

export function confirmPasswordReset(input: {
  uid: string;
  token: string;
  password: string;
}): Promise<{ message: string }> {
  return apiFetch<{ message: string }>("/api/public/password-reset/confirm", {
    method: "POST",
    body: input,
    baseUrl: "",
  });
}

export type ContactInput = {
  name: string;
  company: string;
  contact: string;
  message: string;
  website: string;
};

// The homepage contact form. It talks to our own Next.js server.
export function submitContact(input: ContactInput): Promise<{ message: string }> {
  return apiFetch<{ message: string }>("/api/public/contact", {
    method: "POST",
    body: input,
    baseUrl: "",
  });
}


export type TrackEvent = { status: string; label: string; at: string };

export type TrackResult = {
  tracking_code: string;
  status: string;
  status_label: string;
  company_name: string;
  support_phone: string;
  timeline: TrackEvent[];
};

// Public door: no login. Goes through our own Next.js route.
export function trackDelivery(code: string) {
  return apiFetch<TrackResult>(
    `/api/public/track/${encodeURIComponent(code)}`,
    { baseUrl: "" },
  );
}