"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { ApiError } from "../lib/api";
import {
  assignJob,
  changeJobStatus,
  createJob,
  editJob,
  fetchDrivers,
  fetchJob,
  fetchJobSummary,
  fetchJobs,
  type AssignInput,
  type StatusInput,
} from "../lib/jobs-api";
import type { JobEditPayload, JobPayload } from "../lib/schemas/job";
import type { JobDetail } from "../lib/types/jobs";

// The board refreshes itself (ARCHITECTURE.md section 9), and again when the
// window gets focus. It pauses while the browser tab is hidden.
const REFRESH_MS = 15_000;

export function useJobSummary() {
  return useQuery({
    queryKey: ["jobs", "summary"],
    queryFn: fetchJobSummary,
    refetchInterval: REFRESH_MS,
  });
}

export function useJobs(query: string) {
  return useQuery({
    queryKey: ["jobs", "list", query],
    queryFn: () => fetchJobs(query),
    refetchInterval: REFRESH_MS,
    // While a new filter loads, keep showing the old rows (dimmed).
    placeholderData: keepPreviousData,
  });
}

export function useJob(id: number) {
  return useQuery({
    queryKey: ["jobs", "detail", id],
    queryFn: () => fetchJob(id),
    refetchInterval: REFRESH_MS,
    // Retry only when trying again can help (server trouble or no network).
    // A 404 or 401 will not fix itself.
    retry: (failureCount, error) =>
      failureCount < 2 &&
      (!(error instanceof ApiError) ||
        error.status >= 500 ||
        error.code === "network_error"),
  });
}

export function useDrivers() {
  return useQuery({
    queryKey: ["drivers"],
    queryFn: fetchDrivers,
    staleTime: 60_000,
  });
}

export function useCreateJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: JobPayload) => createJob(payload),
    // The board and its numbers must show the new job.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["jobs"] }),
  });
}

// Assign, unassign and cancel all end the same way: the server sends back the
// job as it is now. We show it at once, then refresh the board and numbers.
function useJobUpdate<TInput>(
  id: number,
  send: (input: TInput) => Promise<JobDetail>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: send,
    onSuccess: (job) => {
      queryClient.setQueryData(["jobs", "detail", id], job);
      return queryClient.invalidateQueries({ queryKey: ["jobs"] });
    },
  });
}

export function useAssignJob(id: number) {
  return useJobUpdate(id, (input: AssignInput) => assignJob(id, input));
}

export function useChangeJobStatus(id: number) {
  return useJobUpdate(id, (input: StatusInput) => changeJobStatus(id, input));
}

export function useEditJob(id: number) {
  return useJobUpdate(id, (input: JobEditPayload) => editJob(id, input));
}
