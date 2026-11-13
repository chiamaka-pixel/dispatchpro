export type JobAction = "assign" | "unassign" | "cancel" | "retry" | "return";

// Mirrors the dispatcher moves in TRANSITIONS (backend/apps/jobs/workflow.py).
// The backend is the real guard. This only decides which buttons to show.
const DISPATCH_ACTIONS: Record<string, JobAction[]> = {
  pending: ["assign", "cancel"],
  assigned: ["unassign", "cancel"],
  accepted: ["cancel"],
  failed: ["retry", "return"],
};

export function allowedActions(status: string): JobAction[] {
  return DISPATCH_ACTIONS[status] ?? [];
}