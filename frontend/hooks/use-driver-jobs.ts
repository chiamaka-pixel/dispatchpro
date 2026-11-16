"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchDriverJobs } from "../lib/jobs-api";

// The driver's list refreshes itself, so a job the dispatcher just assigned
// shows up without the driver pressing anything.
const REFRESH_MS = 15_000;

export function useDriverJobs() {
  return useQuery({
    // Starts with "jobs", so anything that refreshes ["jobs"] refreshes this too.
    queryKey: ["jobs", "driver"],
    queryFn: fetchDriverJobs,
    refetchInterval: REFRESH_MS,
  });
}