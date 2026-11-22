"use client";

import { useEffect, useState } from "react";

import { ApiError } from "../../lib/api";
import {
  deactivateMember,
  listTeam,
  reactivateMember,
  resetMemberLink,
  type TeamMember,
} from "../../lib/team-api";

type ResetBox = { name: string; link: string; minutes: number };

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; members: TeamMember[] };

const ROLE_LABEL: Record<string, string> = {
  admin: "Admin",
  dispatcher: "Dispatcher",
  driver: "Driver",
  customer: "Customer",
};

function friendlyError(error: unknown): string {
  if (error instanceof ApiError) {
    if (
      error.code === "cannot_deactivate_self" ||
      error.code === "driver_has_jobs" ||
      error.code === "cannot_reset_admin" ||
      error.code === "cannot_reset_self" ||
      error.code === "person_inactive"
    ) {
      return error.message;
    }
    if (error.status === 403) return "Only company admins can manage the team.";
    if (error.status === 401) return "Please sign in again.";
    if (error.status === 429) {
      return "You have made many links. Please wait a while and try again.";
    }
    if (error.status === 404) {
      return "This person was not found. Refresh the list and try again.";
    }
    if (error.code === "network_error") {
      return "Cannot reach the server. Check your internet and try again.";
    }
  }
  return "Something went wrong. Please try again.";
}

export function TeamMembers() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [version, setVersion] = useState(0);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [resetFor, setResetFor] = useState<ResetBox | null>(null);
  const [copyNote, setCopyNote] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listTeam().then(
      (members) => {
        if (!cancelled) setState({ kind: "done", members });
      },
      (error: unknown) => {
        if (!cancelled) setState({ kind: "error", message: friendlyError(error) });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [version]);

  async function makeResetLink(member: TeamMember) {
    setProblem(null);
    setCopyNote(null);
    setBusyId(member.id);
    try {
      const result = await resetMemberLink(member.id);
      // The link is built here from the address the admin is using.
      setResetFor({
        name: member.full_name || member.email,
        link: `${window.location.origin}/reset-password/${result.uid}/${result.token}`,
        minutes: result.valid_minutes,
      });
    } catch (error) {
      setProblem(friendlyError(error));
    } finally {
      setBusyId(null);
    }
  }

  async function copyLink(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopyNote("Copied.");
    } catch {
      setCopyNote("Could not copy. Select the link and copy it yourself.");
    }
  }

  async function change(member: TeamMember, action: "deactivate" | "reactivate") {
    setProblem(null);
    setBusyId(member.id);
    try {
      const updated =
        action === "deactivate"
          ? await deactivateMember(member.id)
          : await reactivateMember(member.id);
      setState((current) =>
        current.kind === "done"
          ? {
              kind: "done",
              members: current.members.map((item) =>
                item.id === updated.id ? updated : item,
              ),
            }
          : current,
      );
    } catch (error) {
      setProblem(friendlyError(error));
    } finally {
      setConfirmId(null);
      setBusyId(null);
    }
  }

  return (
    <section className="max-w-2xl space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-text">People</h2>
        <button
          type="button"
          onClick={() => {
            setState({ kind: "loading" });
            setVersion((value) => value + 1);
          }}
          className="min-h-11 rounded-md border border-border px-4 text-sm text-text hover:bg-surface"
        >
          Refresh
        </button>
      </div>

      {problem && (
        <p role="alert" className="text-sm text-danger">
          {problem}
        </p>
      )}

      {state.kind === "loading" && (
        <p className="text-sm text-text-muted">Loading the team...</p>
      )}

      {state.kind === "error" && (
        <p role="alert" className="text-sm text-danger">
          {state.message}
        </p>
      )}

      {state.kind === "done" && (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {state.members.map((member) => {
            const name = member.full_name || member.email;
            return (
              <li
                key={member.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-text">
                    {name}
                    {member.is_you && (
                      <span className="ml-2 text-sm font-normal text-text-muted">
                        (you)
                      </span>
                    )}
                  </p>
                  <p className="truncate text-sm text-text-muted">
                    {member.email}
                  </p>
                  <p className="mt-1 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full border border-border px-2 py-0.5 text-text-muted">
                      {ROLE_LABEL[member.role] ?? member.role}
                    </span>
                    <span
                      className={
                        member.is_active
                          ? "rounded-full bg-primary px-2 py-0.5 font-semibold text-on-primary"
                          : "rounded-full border border-danger px-2 py-0.5 text-danger"
                      }
                    >
                      {member.is_active ? "Active" : "Deactivated"}
                    </span>
                  </p>
                </div>

                {!member.is_you &&
                  member.is_active &&
                  (member.role === "dispatcher" || member.role === "driver") &&
                  confirmId !== member.id && (
                    <button
                      type="button"
                      disabled={busyId === member.id}
                      onClick={() => makeResetLink(member)}
                      className="min-h-11 shrink-0 rounded-md border border-border px-4 text-base text-text hover:bg-bg disabled:opacity-60"
                    >
                      Reset password link
                    </button>
                  )}
                {!member.is_you && (
                  <div className="shrink-0">
                    {member.is_active ? (
                      confirmId === member.id ? (
                        <div className="flex flex-col gap-2">
                          <p className="text-sm text-text">
                            Deactivate {name}? They will not be able to sign in.
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={busyId === member.id}
                              onClick={() => change(member, "deactivate")}
                              className="min-h-11 rounded-md border border-danger px-4 text-base font-semibold text-danger hover:bg-bg disabled:opacity-60"
                            >
                              Yes, deactivate
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmId(null)}
                              className="min-h-11 rounded-md border border-border px-4 text-base text-text hover:bg-bg"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setProblem(null);
                            setConfirmId(member.id);
                          }}
                          className="min-h-11 rounded-md border border-border px-4 text-base text-text hover:bg-bg"
                        >
                          Deactivate
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === member.id}
                        onClick={() => change(member, "reactivate")}
                        className="min-h-11 rounded-md bg-primary px-4 text-base font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60"
                      >
                        Reactivate
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    {resetFor && (
        <div
          aria-live="polite"
          className="space-y-3 rounded-xl border border-border bg-surface p-6"
        >
          <h3 className="text-lg font-semibold text-text">Reset link ready</h3>
          <p className="text-sm text-text">
            Send this link to <strong>{resetFor.name}</strong>. It works once and
            expires in {resetFor.minutes} minutes. Then they choose a new
            password.
          </p>
          <input
            readOnly
            value={resetFor.link}
            aria-label="Password reset link"
            onFocus={(event) => event.currentTarget.select()}
            className="min-h-11 w-full rounded-md border border-border bg-bg px-3 text-sm text-text"
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => copyLink(resetFor.link)}
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-base font-semibold text-on-primary transition-colors hover:bg-primary-hover"
            >
              Copy link
            </button>
            {copyNote && (
              <span role="status" className="text-sm text-text-muted">
                {copyNote}
              </span>
            )}
          </div>
          <p className="text-sm text-text-muted">
            This link is shown only now. If you lose it, press Reset password
            link again.
          </p>
        </div>
      )}
    </section>
  );
}