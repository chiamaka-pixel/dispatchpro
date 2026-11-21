"use client";

import { useEffect, useState } from "react";

import { ApiError } from "../../lib/api";
import {
  deactivateMember,
  listTeam,
  reactivateMember,
  type TeamMember,
} from "../../lib/team-api";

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
      error.code === "driver_has_jobs"
    ) {
      return error.message;
    }
    if (error.status === 403) return "Only company admins can manage the team.";
    if (error.status === 401) return "Please sign in again.";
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
    </section>
  );
}