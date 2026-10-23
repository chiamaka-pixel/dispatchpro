// The one place that talks to the DispatchPro backend.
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
};

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  if (!API_URL) {
    throw new ApiError(
      0,
      "config_error",
      "The API address is not set. Add NEXT_PUBLIC_API_URL to frontend/.env.local and restart the frontend.",
    );
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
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

export type LoginTokens = { access: string; refresh: string };

export function login(email: string, password: string): Promise<LoginTokens> {
  return apiFetch<LoginTokens>("/auth/login/", {
    method: "POST",
    body: { email, password },
  });
}