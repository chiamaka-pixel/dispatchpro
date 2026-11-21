"use client";

import { useEffect, useState } from "react";

import { ApiError } from "../../lib/api";
import {
  listPendingInvitations,
  renewInvitation,
  type PendingInvitation,
} from "../../lib/team-api";

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; items: PendingInvitation[] };

type Fresh = { email: string; role: string; link: string; days: number };

function friendlyError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "cannot_invite") return error.message;
    if (error.status === 403) return "Only company admins can manage invitations.";
    if (error.status === 401) return "Please sign in again.";
    if (error.status === 404) {
      return "This invitation was not found. Refresh the list and try again.";
    }
    if (error.status === 429) {
      return "You have made many invitations. Please wait a while and try again.";
    }
    if (error.code === "network_error") {
      return "Cannot reach the server. Check your internet and try again.";
    }
  }
  return "Something went wrong. Please try again.";
}

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function PendingInvitations() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [version, setVersion] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Fresh | null>(null);
  const [copyNote, setCopyNote] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listPendingInvitations().then(
      (items) => {
        if (!cancelled) setState({ kind: "done", items });
      },
      (error: unknown) => {
        if (!cancelled) setState({ kind: "error", message: friendlyError(error) });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [version]);

  async function renew(item: PendingInvitation) {
    setProblem(null);
    setCopyNote(null);
    setBusyId(item.id);
    try {
      const result = await renewInvitation(item.id);
      // The link is built here from the address the admin is using.
      const link = `${window.location.origin}/accept-invite/${result.token}`;
      setFresh({
        email: result.email,
        role: result.role,
        link,
        days: result.valid_days,
      });
      setState((current) =>
        current.kind === "done"
          ? {
              kind: "done",
              items: current.items.map((entry) =>
                entry.id === item.id
                  ? {
                      id: result.id,
                      email: result.email,
                      role: result.role,
                      expires_at: result.expires_at,
                      expired: false,
                    }
                  : entry,
              ),
            }
          : current,
      );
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

  return (
    <section className="max-w-2xl space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-text">Invitations waiting</h2>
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
        <p className="text-sm text-text-muted">Loading invitations...</p>
      )}

      {state.kind === "error" && (
        <p role="alert" className="text-sm text-danger">
          {state.message}
        </p>
      )}

      {state.kind === "done" && state.items.length === 0 && (
        <p className="text-sm text-text-muted">No invitations are waiting.</p>
      )}

      {state.kind === "done" && state.items.length > 0 && (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {state.items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-text">{item.email}</p>
                <p className="text-sm text-text-muted">
                  {item.role} -{" "}
                  {item.expired
                    ? "Expired"
                    : `Expires ${formatTime(item.expires_at)}`}
                </p>
              </div>
              <button
                type="button"
                disabled={busyId === item.id}
                onClick={() => renew(item)}
                className="min-h-11 shrink-0 rounded-md border border-border px-4 text-base text-text hover:bg-bg disabled:opacity-60"
              >
                New link
              </button>
            </li>
          ))}
        </ul>
      )}

      {fresh && (
        <div
          aria-live="polite"
          className="space-y-3 rounded-xl border border-border bg-surface p-6"
        >
          <h3 className="text-lg font-semibold text-text">New link ready</h3>
          <p className="text-sm text-text">
            Send this link to <strong>{fresh.email}</strong> ({fresh.role}). It
            works once and expires in {fresh.days} days. The old link no longer
            works.
          </p>
          <input
            readOnly
            value={fresh.link}
            aria-label="New invitation link"
            onFocus={(event) => event.currentTarget.select()}
            className="min-h-11 w-full rounded-md border border-border bg-bg px-3 text-sm text-text"
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => copyLink(fresh.link)}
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
            This link is shown only now. If you lose it, press New link again.
          </p>
        </div>
      )}
    </section>
  );
}