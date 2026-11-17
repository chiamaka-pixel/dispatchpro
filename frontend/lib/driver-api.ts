import { apiFetch } from "./api";
import type { DriverMove } from "./driver-actions";
import type { JobDetail } from "./types/jobs";

export type DriverMoveInput = {
  to_status: DriverMove;
  note?: string;
  reason?: string; // required by the backend when to_status is "failed"
};

// One move on one job. The server answers with the job as it is now.
export function driverMove(
  id: number,
  input: DriverMoveInput,
): Promise<JobDetail> {
  return apiFetch<JobDetail>(`/api/backend/jobs/${id}/transition/`, {
    baseUrl: "",
    method: "POST",
    body: input,
  });
}