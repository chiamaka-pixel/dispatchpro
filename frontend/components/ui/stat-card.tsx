// The colour of a number comes from the status colours (globals.css).
type Tone = "in-transit" | "delivered" | "failed";

type StatCardProps = {
  label: string;
  value?: number; // undefined while loading
  tone?: Tone;
};

export function StatCard({ label, value, tone }: StatCardProps) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <p className="text-sm text-text-muted">{label}</p>
      <p
        className="mt-2 text-3xl font-bold tabular-nums text-text"
        style={tone ? { color: `var(--status-${tone}-fg)` } : undefined}
      >
        {value ?? "–"}
      </p>
    </div>
  );
}