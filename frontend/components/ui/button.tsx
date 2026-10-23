import { Loader2 } from "lucide-react";
import type { ComponentProps } from "react";

type ButtonProps = ComponentProps<"button"> & {
  loading?: boolean;
};

export function Button({
  loading = false,
  disabled,
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-base font-semibold text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {loading && (
        <Loader2
          className="size-5 animate-spin"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
}
