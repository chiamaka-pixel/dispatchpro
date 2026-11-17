"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";

import { useDriverMove } from "../../hooks/use-driver-jobs";
import { ApiError } from "../../lib/api";
import {
  FAIL_REASONS,
  driverActions,
  type DriverAction,
} from "../../lib/driver-actions";
import type { JobDetail } from "../../lib/types/jobs";
import { Button } from "../ui/button";
import { Modal } from "../ui/modal";

const FIELD =
  "w-full rounded-md border border-border bg-bg px-3 py-2 text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const BASE =
  "inline-flex min-h-12 w-full items-center justify-center rounded-md px-4 text-base font-semibold transition-colors disabled:opacity-60";
const STYLES = {
  primary: `${BASE} bg-primary text-on-primary hover:bg-primary-hover`,
  neutral: `${BASE} border border-border text-text hover:bg-accent-soft`,
  danger: `${BASE} border border-danger text-danger hover:bg-accent-soft`,
} as const;

// null means "your session ended": the caller sends the person to login.
function failureMessage(error: unknown): string | null {
  if (error instanceof ApiError) {
    if (error.status === 401) return null;
    if (error.code === "network_error") {
      return "Cannot reach the server. Check your internet and try again.";
    }
    if ([400, 403, 404, 409].includes(error.status)) return error.message;
  }
  return "Something went wrong. Please try again.";
}

function MoveForm({
  job,
  action,
  onClose,
}: {
  job: JobDetail;
  action: DriverAction;
  onClose: () => void;
}) {
  const router = useRouter();
  const reasonId = useId();
  const noteId = useId();
  const move = useDriverMove(job.id);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (action.needsReason && !reason) {
      setError("Choose a reason.");
      return;
    }
    setError(null);
    const trimmed = note.trim();
    try {
      await move.mutateAsync({
        to_status: action.to,
        ...(action.needsReason ? { reason } : {}),
        ...(trimmed ? { note: trimmed } : {}),
      });
      if (action.leavesList) router.push("/driver");
      else onClose();
    } catch (failure) {
      const message = failureMessage(failure);
      if (message === null) router.replace("/login");
      else setError(message);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <p className="text-text-muted">{action.question(job.tracking_code)}</p>

      {action.needsReason && (
        <div>
          <label htmlFor={reasonId} className="mb-1 block text-sm text-text-muted">
            Reason
          </label>
          <select
            id={reasonId}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className={FIELD}
          >
            <option value="">Choose a reason</option>
            {FAIL_REASONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label htmlFor={noteId} className="mb-1 block text-sm text-text-muted">
          Note (optional)
        </label>
        <textarea
          id={noteId}
          rows={3}
          maxLength={300}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className={FIELD}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        {action.style === "danger" ? (
          <button
            type="submit"
            disabled={move.isPending}
            className={`${STYLES.danger} sm:w-auto`}
          >
            {move.isPending ? "Saving..." : action.label}
          </button>
        ) : (
          <Button type="submit" loading={move.isPending}>
            {move.isPending ? "Saving..." : action.label}
          </Button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-11 items-center px-3 text-text-muted hover:text-text"
        >
          Go back
        </button>
      </div>
    </form>
  );
}

export function DriverJobActions({ job }: { job: JobDetail }) {
  const [open, setOpen] = useState<DriverAction | null>(null);
  const actions = driverActions(job.status);
  if (actions.length === 0) return null;

  const close = () => setOpen(null);

  return (
    // Sticks to the bottom of the screen, where a thumb reaches.
    // -mx-4 cancels the page padding so the bar spans the full width.
    <div className="sticky bottom-0 z-10 -mx-4 border-t border-border bg-bg p-4">
      <div className="grid auto-cols-fr grid-flow-col gap-3">
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            onClick={() => setOpen(action)}
            className={STYLES[action.style]}
          >
            {action.label}
          </button>
        ))}
      </div>
      <Modal open={open !== null} title={open?.title ?? ""} onClose={close}>
        {open && <MoveForm job={job} action={open} onClose={close} />}
      </Modal>
    </div>
  );
}