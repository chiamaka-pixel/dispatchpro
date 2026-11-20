import { apiFetch } from "./api";

export type InviteRole = "dispatcher" | "driver";

export type InviteInput = { email: string; role: InviteRole };

export type InviteResult = {
  email: string;
  role: InviteRole;
  expires_at: string;
  valid_days: number;
  // The secret part of the link. Django shows it once and does not keep it.
  token: string;
};

export function createInvitation(input: InviteInput): Promise<InviteResult> {
  return apiFetch<InviteResult>("/api/backend/auth/invitations/", {
    method: "POST",
    body: input,
    baseUrl: "",
  });
}