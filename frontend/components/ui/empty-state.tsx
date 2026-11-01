import { Inbox } from "lucide-react";

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <Inbox
        className="size-8 text-text-muted"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <p className="text-base text-text-muted">{message}</p>
    </div>
  );
}