import { apiFetch } from "./api";
import type { Job, JobSummary, Page } from "./types/jobs";

// baseUrl "" means: ask our own Next.js server, which adds the token.
const OWN_SERVER = { baseUrl: "" };

export function fetchJobs(query: string): Promise<Page<Job>> {
  const suffix = query ? `?${query}` : "";
  return apiFetch<Page<Job>>(`/api/backend/jobs/${suffix}`, OWN_SERVER);
}

export function fetchJobSummary(): Promise<JobSummary> {
  return apiFetch<JobSummary>("/api/backend/jobs/summary/", OWN_SERVER);
}