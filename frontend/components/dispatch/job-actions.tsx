"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";

import {
  useAssignJob,
  useChangeJobStatus,
  useDrivers,
} from "../../hooks/use-jobs";
import { ApiError } from "../../lib/api";
import { allowedActions, type JobAction } from "../../lib/job-actions";
import type { StatusInput } from "../../lib/jobs-api";
import type { JobDetail } from "../../lib/types/jobs";
import { Button } from "../ui/button";
import { Modal } from "../ui/modal";
import { EditJobForm } from "./edit-job-form";

const FIELD =
  "w-full rounded-md border border-border bg-bg px-3 py-2 text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const BUTTON =
  "inline-flex min-h-11 items-center justify-center rounded-md px-4 text-base font-semibold transition-colors disabled:opacity-60";

const STYLES = {
  primary: `${BUTTON} bg-primary text-on-primary hover:bg-primary-hover`,
  neutral: `${BUTTON} border border-border text-text hover:bg-accent-soft`,
  danger: `${BUTTON} border border-danger text-danger hover:bg-accent-soft`,
} as const;

// The label and look of each button on the page.
const BUTTONS: Record<JobAction, { label: string; style: keyof typeof STYLES }> =
  {
    assign: { label: "Assign driver", style: "primary" },
    retry: { label: "Retry delivery", style: "primary" },
    unassign: { label: "Unassign driver", style: "neutral" },
    return: { label: "Mark returned", style: "neutral" },
    cancel: { label: "Cancel job", style: "danger" },
  };

// null means "your session ended": the caller sends the person to login.
function failureMessage(error: unknown): string | null {
  if (error instanceof ApiError) {
    if (error.status === 401) return null;
    if (error.code === "network_error") {
      return "Cannot reach the server. Check your internet and try again.";
    }
    if ([400, 403, 409].includes(error.status)) return error.message;
  }
  return "Something went wrong. Please try again.";
}

function NoteField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm text-text-muted">
        Note (optional)
      </label>
      <textarea
        id={id}
        rows={3}
        maxLength={300}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={FIELD}
      />
    </div>
  );
}

function AssignForm({
  job,
  onClose,
}: {
  job: JobDetail;
  onClose: () => void;
}) {
  const router = useRouter();
  const selectId = useId();
  const drivers = useDrivers();
  const assign = useAssignJob(job.id);
  const [driverId, setDriverId] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!driverId) {
      setError("Choose a driver.");
      return;
    }
    setError(null);
    const trimmed = note.trim();
    try {
      await assign.mutateAsync({
        driver_id: Number(driverId),
        ...(trimmed ? { note: trimmed } : {}),
      });
      onClose();
    } catch (failure) {
      const message = failureMessage(failure);
      if (message === null) router.replace("/login");
      else setError(message);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <p className="text-text-muted">
        Choose who will deliver {job.tracking_code}.
      </p>
      <div>
        <label htmlFor={selectId} className="mb-1 block text-sm text-text-muted">
          Driver
        </label>
        <select
          id={selectId}
          value={driverId}
          onChange={(event) => setDriverId(event.target.value)}
          disabled={drivers.isPending}
          className={FIELD}
        >
          <option value="">
            {drivers.isPending ? "Loading drivers..." : "Choose a driver"}
          </option>
          {drivers.data?.results.map((driver) => (
            <option key={driver.id} value={driver.id}>
              {driver.full_name} · {driver.availability.replace(/_/g, " ")} ·{" "}
              {driver.active_jobs} active
            </option>
          ))}
        </select>
        {drivers.isError && (
          <p role="alert" className="mt-1 text-sm text-danger">
            Could not load drivers.
          </p>
        )}
      </div>
      <NoteField value={note} onChange={setNote} />
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex items-center gap-3">
        <Button type="submit" loading={assign.isPending}>
          {assign.isPending ? "Assigning..." : "Assign driver"}
        </Button>
        <button
          type="button"
          onClick={onClose}
          className={`${BUTTON} text-text-muted hover:text-text`}
        >
          Go back
        </button>
      </div>
    </form>
  );
}

// Everything except "assign" is a plain status change with an optional note.
type StatusKind = Exclude<JobAction, "assign">;

const STATUS_COPY: Record<
  StatusKind,
  {
    title: string;
    to: StatusInput["to_status"];
    confirm: string;
    busy: string;
    danger: boolean;
    question: (job: JobDetail) => string;
  }
> = {
  unassign: {
    title: "Unassign driver",
    to: "pending",
    confirm: "Unassign",
    busy: "Unassigning...",
    danger: false,
    question: (job) =>
      `Take ${job.driver?.full_name ?? "the driver"} off ${job.tracking_code}? The job goes back to Pending, and you can assign another driver.`,
  },
  cancel: {
    title: "Cancel job",
    to: "cancelled",
    confirm: "Cancel job",
    busy: "Cancelling...",
    danger: true,
    question: (job) =>
      `Cancel ${job.tracking_code}? A cancelled job cannot be started again.`,
  },
  retry: {
    title: "Retry delivery",
    to: "pending",
    confirm: "Retry delivery",
    busy: "Retrying...",
    danger: false,
    question: (job) =>
      `Try ${job.tracking_code} again? The job goes back to Pending, and you can assign a driver.`,
  },
  return: {
    title: "Mark returned",
    to: "returned",
    confirm: "Mark returned",
    busy: "Saving...",
    danger: true,
    question: (job) =>
      `Mark ${job.tracking_code} as returned to the sender? The job ends, and this cannot be undone.`,
  },
};

const STATUS_KINDS = Object.keys(STATUS_COPY) as StatusKind[];

function StatusForm({
  job,
  kind,
  onClose,
}: {
  job: JobDetail;
  kind: StatusKind;
  onClose: () => void;
}) {
  const router = useRouter();
  const change = useChangeJobStatus(job.id);
  const copy = STATUS_COPY[kind];
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const trimmed = note.trim();
    try {
      await change.mutateAsync({
        to_status: copy.to,
        ...(trimmed ? { note: trimmed } : {}),
      });
      onClose();
    } catch (failure) {
      const message = failureMessage(failure);
      if (message === null) router.replace("/login");
      else setError(message);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <p className="text-text-muted">{copy.question(job)}</p>
      <NoteField value={note} onChange={setNote} />
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex items-center gap-3">
        {copy.danger ? (
          <button
            type="submit"
            disabled={change.isPending}
            className={STYLES.danger}
          >
            {change.isPending ? copy.busy : copy.confirm}
          </button>
        ) : (
          <Button type="submit" loading={change.isPending}>
            {change.isPending ? copy.busy : copy.confirm}
          </Button>
        )}
        <button
          type="button"
          onClick={onClose}
          className={`${BUTTON} text-text-muted hover:text-text`}
        >
          Go back
        </button>
      </div>
    </form>
  );
}

export function JobActions({ job }: { job: JobDetail }) {
  const [open, setOpen] = useState<JobAction | null>(null);
  const [editing, setEditing] = useState(false);
  const actions = allowedActions(job.status);
  // Facts can be fixed only until the rider has accepted the job.
  const canEdit = job.status === "pending" || job.status === "assigned";
  // A cancelled job is final. The way forward is a fresh job with the same details.
  if (job.status === "cancelled") {
    return (
      <Link
        href={`/dispatch/jobs/new?copy=${job.id}`}
        className={STYLES.primary}
      >
        Create a copy
      </Link>
    );
  }
  if (actions.length === 0) return null;

  const close = () => setOpen(null);

  return (
    <div className="flex flex-wrap gap-3">
      {actions.map((action) => (
        <button
          key={action}
          type="button"
          onClick={() => setOpen(action)}
          className={STYLES[BUTTONS[action].style]}
        >
          {BUTTONS[action].label}
        </button>
      ))}

      {canEdit && (
        <>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={STYLES.neutral}
          >
            Edit job
          </button>
          <Modal open={editing} title="Edit job" onClose={() => setEditing(false)}>
            {editing && (
              <EditJobForm job={job} onClose={() => setEditing(false)} />
            )}
          </Modal>
        </>
      )}

      {/* The box content exists only while open, so it starts fresh each time. */}
      {actions.includes("assign") && (
        <Modal open={open === "assign"} title="Assign driver" onClose={close}>
          {open === "assign" && <AssignForm job={job} onClose={close} />}
        </Modal>
      )}
      {STATUS_KINDS.filter((kind) => actions.includes(kind)).map((kind) => (
        <Modal
          key={kind}
          open={open === kind}
          title={STATUS_COPY[kind].title}
          onClose={close}
        >
          {open === kind && (
            <StatusForm job={job} kind={kind} onClose={close} />
          )}
        </Modal>
      ))}
    </div>
  );
}