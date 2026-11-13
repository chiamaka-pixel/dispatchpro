"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";

import {
  useAssignJob,
  useChangeJobStatus,
  useDrivers,
} from "../../hooks/use-jobs";
import { ApiError } from "../../lib/api";
import { allowedActions, type JobAction } from "../../lib/job-actions";
import type { JobDetail } from "../../lib/types/jobs";
import { Button } from "../ui/button";
import { Modal } from "../ui/modal";

const FIELD =
  "w-full rounded-md border border-border bg-bg px-3 py-2 text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const BUTTON =
  "inline-flex min-h-11 items-center justify-center rounded-md px-4 text-base font-semibold transition-colors disabled:opacity-60";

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

const STATUS_COPY = {
  unassign: {
    title: "Unassign driver",
    to: "pending",
    confirm: "Unassign",
    busy: "Unassigning...",
  },
  cancel: {
    title: "Cancel job",
    to: "cancelled",
    confirm: "Cancel job",
    busy: "Cancelling...",
  },
} as const;

function StatusForm({
  job,
  kind,
  onClose,
}: {
  job: JobDetail;
  kind: "unassign" | "cancel";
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
      <p className="text-text-muted">
        {kind === "unassign"
          ? `Take ${job.driver?.full_name ?? "the driver"} off ${job.tracking_code}? The job goes back to Pending, and you can assign another driver.`
          : `Cancel ${job.tracking_code}? A cancelled job cannot be started again.`}
      </p>
      <NoteField value={note} onChange={setNote} />
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex items-center gap-3">
        {kind === "cancel" ? (
          <button
            type="submit"
            disabled={change.isPending}
            className={`${BUTTON} border border-danger text-danger hover:bg-accent-soft`}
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
  const actions = allowedActions(job.status);
  if (actions.length === 0) return null;

  const close = () => setOpen(null);

  return (
    <div className="flex flex-wrap gap-3">
      {actions.includes("assign") && (
        <button
          type="button"
          onClick={() => setOpen("assign")}
          className={`${BUTTON} bg-primary text-on-primary hover:bg-primary-hover`}
        >
          Assign driver
        </button>
      )}
      {actions.includes("unassign") && (
        <button
          type="button"
          onClick={() => setOpen("unassign")}
          className={`${BUTTON} border border-border text-text hover:bg-accent-soft`}
        >
          Unassign driver
        </button>
      )}
      {actions.includes("cancel") && (
        <button
          type="button"
          onClick={() => setOpen("cancel")}
          className={`${BUTTON} border border-danger text-danger hover:bg-accent-soft`}
        >
          Cancel job
        </button>
      )}

      {/* The box content exists only while open, so it starts fresh each time. */}
      {actions.includes("assign") && (
        <Modal open={open === "assign"} title="Assign driver" onClose={close}>
          {open === "assign" && <AssignForm job={job} onClose={close} />}
        </Modal>
      )}
      {actions.includes("unassign") && (
        <Modal
          open={open === "unassign"}
          title={STATUS_COPY.unassign.title}
          onClose={close}
        >
          {open === "unassign" && (
            <StatusForm job={job} kind="unassign" onClose={close} />
          )}
        </Modal>
      )}
      {actions.includes("cancel") && (
        <Modal
          open={open === "cancel"}
          title={STATUS_COPY.cancel.title}
          onClose={close}
        >
          {open === "cancel" && (
            <StatusForm job={job} kind="cancel" onClose={close} />
          )}
        </Modal>
      )}
    </div>
  );
}