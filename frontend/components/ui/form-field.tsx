import { useId } from "react";
import type { ComponentProps } from "react";

type FormFieldProps = ComponentProps<"input"> & {
  label: string;
  error?: string;
  helper?: string;
};

export function FormField({
  label,
  error,
  helper,
  id,
  className = "",
  ...props
}: FormFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const message = error ?? helper;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-text">
        {label}
      </label>
      <input
        {...props}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={`min-h-11 rounded-md border bg-bg px-3 text-base text-text placeholder:text-text-muted ${
          error ? "border-danger" : "border-border"
        } ${className}`}
      />
      {message && (
        <p
          id={messageId}
          className={`text-sm ${error ? "text-danger" : "text-text-muted"}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}