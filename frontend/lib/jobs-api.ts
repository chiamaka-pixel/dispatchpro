import { apiFetch } from "./api";
import type { JobPayload } from "./schemas/job";
import type { Driver, Job, JobDetail, JobSummary, Page } from "./types/jobs";

// baseUrl "" means: ask our own Next.js server, which adds the token.
const OWN_SERVER = { baseUrl: "" };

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