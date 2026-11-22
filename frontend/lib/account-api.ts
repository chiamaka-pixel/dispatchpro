import { apiFetch } from "./api";

// Calls Django through the pipe. The browser never sees the token:
// the pipe adds it from the httpOnly cookie.
export async function changeMyPassword(input: {
  current_password: string;
  new_password: string;
}): Promise<void> {
  await apiFetch("/api/backend/auth/change-password/", {
    method: "POST",
    body: input,
    baseUrl: "",
  });
}