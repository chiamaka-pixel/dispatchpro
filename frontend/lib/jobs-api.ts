import { apiFetch } from "./api";
import type { JobEditPayload, JobPayload } from "./schemas/job";
import type { Driver, Job, JobDetail, JobSummary, Page } from "./types/jobs";

// baseUrl "" means: ask our own Next.js server, which adds the token.
const OWN_SERVER = { baseUrl: "" };

export type AssignInput = { driver_id: number; note?: string };
export type StatusInput = { to_status: "pending" | "cancelled" | "returned"; note?: string };

export function fetchJobs(query: string): Promise<Page<Job>> {
  const suffix = query ? `?${query}` : "";
  return apiFetch<Page<Job>>(`/api/backend/jobs/${suffix}`, OWN_SERVER);
}

export function fetchJob(id: number): Promise<JobDetail> {
  return apiFetch<JobDetail>(`/api/backend/jobs/${id}/`, OWN_SERVER);
}

export function fetchJobSummary(): Promise<JobSummary> {
  return apiFetch<JobSummary>("/api/backend/jobs/summary/", OWN_SERVER);
}

// First page only (25 drivers). Enough for now; see Known problems.
export function fetchDrivers(): Promise<Page<Driver>> {
  return apiFetch<Page<Driver>>("/api/backend/drivers/", OWN_SERVER);
}

export function createJob(payload: JobPayload): Promise<Job> {
  return apiFetch<Job>("/api/backend/jobs/", {
    ...OWN_SERVER,
    method: "POST",
    body: payload,
  });
}

export function assignJob(id: number, input: AssignInput): Promise<JobDetail> {
  return apiFetch<JobDetail>(`/api/backend/jobs/${id}/assign/`, {
    ...OWN_SERVER,
    method: "POST",
    body: input,
  });
}

// Unassign is "go back to pending". Cancel is "go to cancelled".
export function changeJobStatus(
  id: number,
  input: StatusInput,
): Promise<JobDetail> {
  return apiFetch<JobDetail>(`/api/backend/jobs/${id}/transition/`, {
    ...OWN_SERVER,
    method: "POST",
    body: input,
  });
}

// The signed-in driver's own jobs (newest first, first page only).
export function fetchDriverJobs(): Promise<Page<Job>> {
  return apiFetch<Page<Job>>("/api/backend/driver/jobs/", OWN_SERVER);
}

// Fix the facts of a Pending or Assigned job. Django writes a history line.
export function editJob(id: number, input: JobEditPayload): Promise<JobDetail> {
  return apiFetch<JobDetail>(`/api/backend/jobs/${id}/edit/`, {
    ...OWN_SERVER,
    method: "POST",
    body: input,
  });
}
