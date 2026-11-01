import {
  Ban,
  CircleCheck,
  CircleX,
  Clock,
  Package,
  ThumbsUp,
  Truck,
  Undo2,
  UserCheck,
  type LucideIcon,
} from "lucide-react";

import {
  STATUS_LABELS,
  isJobStatus,
  type JobStatus,
} from "../../lib/status";

const ICONS: Record<JobStatus, LucideIcon> = {
  pending: Clock,
  assigned: UserCheck,
  accepted: ThumbsUp,
  picked_up: Package,
  in_transit: Truck,
  delivered: CircleCheck,
  failed: CircleX,
  returned: Undo2,
  cancelled: Ban,
};

type StatusBadgeProps = {
  // A plain string, because it comes from the server. Unknown words are
  // shown in the neutral "pending" look instead of breaking the page.
  status: string;
  className?: string;
};

/**
 * The ONLY way a job status is shown. The colours live in globals.css as
 * --status-*-fg and --status-*-bg (DESIGN_SYSTEM.md section 2.2).
 */
export function StatusBadge({ status, className = "" }: StatusBadgeProps) {
  const known = isJobStatus(status);
  const key: JobStatus = known ? status : "pending";
  const Icon = ICONS[key];
  const cssName = key.replace("_", "-");
  const label = known ? STATUS_LABELS[key] : status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}
      style={{
        color: `var(--status-${cssName}-fg)`,
        backgroundColor: `var(--status-${cssName}-bg)`,
      }}
    >
      <Icon size={14} strokeWidth={1.75} aria-hidden="true" />
      {label}
    </span>
  );
}