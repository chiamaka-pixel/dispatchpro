"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ApiError } from "../../lib/api";
import { inviteSchema, type InviteValues } from "../../lib/schemas/team";
import { createInvitation, type InviteResult } from "../../lib/team-api";
import { Button } from "../ui/button";
import { FormField } from "../ui/form-field";

type Created = { result: InviteResult; link: string };

function friendlyError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "cannot_invite") return error.message;
    if (error.status === 403) return "Only company admins can invite people.";
    if (error.status === 401) return "Please sign in again.";
    if (error.status === 429) {
      return "You have made many invitations. Please wait a while and try again.";
    }
    if (error.code === "network_error") {
      return "Cannot reach the server. Check your internet and try again.";
    }
    if (error.code === "validation_error") {
      return "Check the email address and the role, then try again.";
    }
  }
  return "Something went wrong. Please try again.";
}

export function InviteForm() {
  const [created, setCreated] = useState<Created | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [copyNote, setCopyNote] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    mode: "onBlur",
    defaultValues: { email: "", role: "dispatcher" },
  });

  async function onSubmit(values: InviteValues) {
    setProblem(null);
    setCopyNote(null);
    setCreated(null);
    try {
      const result = await createInvitation(values);
      // The link is built here from the address the admin is using.
      const link = `${window.location.origin}/accept-invite/${result.token}`;
      setCreated({ result, link });
      reset({ email: "", role: values.role });
    } catch (error) {
      setProblem(friendlyError(error));
    }
  }

  async function copyLink(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopyNote("Copied.");
    } catch {
      setCopyNote("Could not copy. Select the link and copy it yourself.");
    }
  }

  return (
    <div className="max-w-md space-y-6">
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-6"
      >
        <h2 className="text-lg font-semibold text-text">Invite a person</h2>
        <FormField
          label="Email"
          type="email"
          autoComplete="off"
          error={errors.email?.message}
          {...register("email")}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="invite-role" className="text-sm font-medium text-text">
            Role
          </label>
          <select
            id="invite-role"
            className="min-h-11 rounded-md border border-border bg-bg px-3 text-base text-text"
            {...register("role")}
          >
            <option value="dispatcher">Dispatcher</option>
            <option value="driver">Driver</option>
          </select>
          {errors.role && (
            <p className="text-sm text-danger">{errors.role.message}</p>
          )}
        </div>
        <Button type="submit" loading={isSubmitting}>
          Create invitation
        </Button>
        {problem && (
          <p role="alert" className="text-sm text-danger">
            {problem}
          </p>
        )}
      </form>

      {created && (
        <section
          aria-live="polite"
          className="space-y-3 rounded-xl border border-border bg-surface p-6"
        >
          <h2 className="text-lg font-semibold text-text">Invitation ready</h2>
          <p className="text-sm text-text">
            Send this link to <strong>{created.result.email}</strong> (
            {created.result.role}). It works once and expires in{" "}
            {created.result.valid_days} days.
          </p>
          <input
            readOnly
            value={created.link}
            aria-label="Invitation link"
            onFocus={(event) => event.currentTarget.select()}
            className="min-h-11 w-full rounded-md border border-border bg-bg px-3 text-sm text-text"
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => copyLink(created.link)}
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-base font-semibold text-on-primary transition-colors hover:bg-primary-hover"
            >
              Copy link
            </button>
            {copyNote && (
              <span role="status" className="text-sm text-text-muted">
                {copyNote}
              </span>
            )}
          </div>
          <p className="text-sm text-text-muted">
            This link is shown only now. If you lose it, invite the same email
            again. The old link then stops working.
          </p>
        </section>
      )}
    </div>
  );
}