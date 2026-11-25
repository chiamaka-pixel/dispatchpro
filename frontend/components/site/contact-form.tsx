"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";

import { ApiError, submitContact } from "../../lib/api";
import { contactSchema, type ContactValues } from "../../lib/schemas/contact";
import { PRIMARY_BTN } from "./buttons";

const INPUT =
  "w-full rounded-[10px] border border-hp-line bg-hp-surface-mid px-4 py-2.5 text-[15px] leading-6 text-hp-text placeholder:text-hp-text-muted focus:border-hp-amber focus:outline-none focus:ring-1 focus:ring-hp-amber";

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[13px] font-semibold text-hp-text">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-[13px] text-hp-error">
          {error}
        </p>
      )}
    </div>
  );
}

function friendlyError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) {
      return "You have sent several messages. Please wait a while and try again.";
    }
    if (error.code === "network_error") {
      return "Cannot reach the server. Check your internet and try again.";
    }
  }
  return "We could not send your message. Please try again, or call or message us.";
}

export function ContactForm() {
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    mode: "onBlur",
    defaultValues: {
      name: "",
      company: "",
      contact: "",
      message: "",
      website: "",
    },
  });

  async function onSubmit(values: ContactValues) {
    setProblem(null);
    setSent(false);
    try {
      await submitContact({
        name: values.name,
        company: values.company,
        contact: values.contact,
        message: values.message,
        website: values.website ?? "",
      });
      setSent(true);
      reset();
    } catch (error) {
      setProblem(friendlyError(error));
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-4 rounded-2xl border border-hp-line bg-hp-surface-low p-6 md:p-8"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field id="contact-name" label="Name" error={errors.name?.message}>
          <input
            id="contact-name"
            type="text"
            autoComplete="name"
            placeholder="Your full name"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "contact-name-error" : undefined}
            className={INPUT}
            {...register("name")}
          />
        </Field>
        <Field
          id="contact-company"
          label="Company name"
          error={errors.company?.message}
        >
          <input
            id="contact-company"
            type="text"
            autoComplete="organization"
            placeholder="Your delivery company"
            aria-invalid={errors.company ? true : undefined}
            aria-describedby={
              errors.company ? "contact-company-error" : undefined
            }
            className={INPUT}
            {...register("company")}
          />
        </Field>
      </div>

      <Field
        id="contact-contact"
        label="Phone or email"
        error={errors.contact?.message}
      >
        <input
          id="contact-contact"
          type="text"
          autoComplete="email"
          placeholder="Phone number or email address"
          aria-invalid={errors.contact ? true : undefined}
          aria-describedby={errors.contact ? "contact-contact-error" : undefined}
          className={INPUT}
          {...register("contact")}
        />
      </Field>

      <Field id="contact-message" label="Message" error={errors.message?.message}>
        <textarea
          id="contact-message"
          rows={4}
          placeholder="Tell us how many riders you manage and where you operate"
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? "contact-message-error" : undefined}
          className={INPUT}
          {...register("message")}
        />
      </Field>

      {/* Spam trap: hidden from people, filled in by bots. */}
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
      >
        <label>
          Website
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            {...register("website")}
          />
        </label>
      </div>

      <div>
        <button
          type="submit"
          disabled={isSubmitting}
          className={`${PRIMARY_BTN} disabled:opacity-60`}
        >
          {isSubmitting ? "Sending..." : "Send"}
        </button>
      </div>

      <p className="text-[13px] leading-5 text-hp-text-muted">
        We use your details only to reply to your message. Read our{" "}
        <Link href="/privacy" className="text-hp-amber underline">
          Privacy page
        </Link>{" "}
        to see how we handle your information and your rights.
      </p>
      {sent && (
        <p role="status" className="text-[15px] text-hp-on-success-container">
          Thank you. We received your message and will reply soon.
        </p>
      )}
      {problem && (
        <p role="alert" className="text-[15px] text-hp-error">
          {problem}
        </p>
      )}
    </form>
  );
}