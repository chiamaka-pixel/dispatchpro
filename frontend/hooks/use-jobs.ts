"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { fetchDrivers, fetchJobSummary, fetchJobs } from "../lib/jobs-api";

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

export function useDrivers() {
  return useQuery({
    queryKey: ["drivers"],
    queryFn: fetchDrivers,
    staleTime: 60_000,
  });
}