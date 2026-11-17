// The moves a DRIVER may make. This is a copy of the driver rows in TRANSITIONS
// (backend/apps/jobs/workflow.py). The backend is the real guard: this only
// decides which buttons to show. If TRANSITIONS changes, change both.
export type DriverMove =
  | "accepted"
  | "pending"
  | "picked_up"
  | "in_transit"
  | "delivered"
  | "failed";

export type DriverAction = {
  id: string;
  label: string; // the button
  to: DriverMove;
  title: string; // the box title
  question: (trackingCode: string) => string;
  style: "primary" | "neutral" | "danger";
  needsReason?: boolean;
  // After this move the job is no longer the driver's, so go back to the list.
  leavesList?: boolean;
};

const ACTIONS: Record<string, DriverAction[]> = {
  assigned: [
    {
      id: "accept",
      label: "Accept",
      to: "accepted",
      title: "Accept job",
      question: (code) => `Accept ${code}? The dispatcher will see that you are on it.`,
      style: "primary",
    },
    {
      id: "reject",
      label: "Reject",
      to: "pending",
      title: "Reject job",
      question: (code) =>
        `Reject ${code}? It goes back to the dispatcher, who will give it to someone else.`,
      style: "neutral",
      leavesList: true,
    },
  ],
  accepted: [
    {
      id: "pickup",
      label: "Picked up",
      to: "picked_up",
      title: "Picked up",
      question: (code) => `Confirm that you have collected ${code} from the sender?`,
      style: "primary",
    },
  ],
  picked_up: [
    {
      id: "start",
      label: "Start trip",
      to: "in_transit",
      title: "Start trip",
      question: (code) => `Start the trip to the drop-off address for ${code}?`,
      style: "primary",
    },
  ],
  in_transit: [
    {
      id: "deliver",
      label: "Delivered",
      to: "delivered",
      title: "Delivered",
      question: (code) => `Confirm that ${code} was delivered? This cannot be undone.`,
      style: "primary",
    },
    {
      id: "fail",
      label: "Failed",
      to: "failed",
      title: "Delivery failed",
      question: (code) => `${code} could not be delivered. Choose the reason.`,
      style: "danger",
      needsReason: true,
    },
  ],
};

export function driverActions(status: string): DriverAction[] {
  return ACTIONS[status] ?? [];
}

// Copy of FailedDelivery.Reason in the backend (apps/jobs/models.py).
export const FAIL_REASONS = [
  { value: "customer_unavailable", label: "Customer unavailable" },
  { value: "wrong_address", label: "Wrong address" },
  { value: "customer_refused", label: "Customer refused" },
  { value: "phone_unreachable", label: "Phone unreachable" },
  { value: "vehicle_breakdown", label: "Vehicle breakdown" },
  { value: "package_damaged", label: "Package damaged" },
  { value: "other", label: "Other" },
] as const;