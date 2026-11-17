"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { driverMove, type DriverMoveInput } from "../lib/driver-api";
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

// One move (accept, picked up, ...). We show the answer at once, then refresh.
export function useDriverMove(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: DriverMoveInput) => driverMove(id, input),
    onSuccess: (job) => {
      queryClient.setQueryData(["jobs", "detail", id], job);
      return queryClient.invalidateQueries({ queryKey: ["jobs"] });
    },
  });
}