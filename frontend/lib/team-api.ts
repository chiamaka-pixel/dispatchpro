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

export type TeamMember = {
  id: number;
  email: string;
  full_name: string;
  phone: string;
  role: string;
  is_active: boolean;
  is_you: boolean;
};

export type PendingInvitation = {
  id: number;
  email: string;
  role: string;
  expires_at: string;
  expired: boolean;
};

export type RenewResult = {
  id: number;
  email: string;
  role: string;
  expires_at: string;
  valid_days: number;
  // The secret part of the link. Django shows it once and does not keep it.
  token: string;
};

export function listTeam(): Promise<TeamMember[]> {
  return apiFetch<TeamMember[]>("/api/backend/team/", { baseUrl: "" });
}

// The pipe wants a JSON body on every POST, so we send an empty one.
export function deactivateMember(id: number): Promise<TeamMember> {
  return apiFetch<TeamMember>(`/api/backend/team/${id}/deactivate/`, {
    method: "POST",
    body: {},
    baseUrl: "",
  });
}

export function reactivateMember(id: number): Promise<TeamMember> {
  return apiFetch<TeamMember>(`/api/backend/team/${id}/reactivate/`, {
    method: "POST",
    body: {},
    baseUrl: "",
  });
}

export function listPendingInvitations(): Promise<PendingInvitation[]> {
  return apiFetch<PendingInvitation[]>("/api/backend/team/invitations/", {
    baseUrl: "",
  });
}

export function renewInvitation(id: number): Promise<RenewResult> {
  return apiFetch<RenewResult>(`/api/backend/team/invitations/${id}/renew/`, {
    method: "POST",
    body: {},
    baseUrl: "",
  });
}

export type ResetLinkResult = {
  email: string;
  uid: string;
  token: string;
  valid_minutes: number;
};

// An admin makes a one-time reset link for a dispatcher or a driver.
export function resetMemberLink(id: number): Promise<ResetLinkResult> {
  return apiFetch<ResetLinkResult>(`/api/backend/team/${id}/reset-link/`, {
    method: "POST",
    body: {},
    baseUrl: "",
  });
}