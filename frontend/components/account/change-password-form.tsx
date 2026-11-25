"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { changeMyPassword } from "../../lib/account-api";
import { ApiError } from "../../lib/api";
import {
  changePasswordSchema,
  type ChangePasswordValues,
} from "../../lib/schemas/auth";
import { Button } from "../ui/button";
import { FormField } from "../ui/form-field";

function problemFor(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "wrong_password" || error.code === "weak_password") {
      // Django explains it in plain words.
      return error.message;
    }
    if (error.status === 429) {
      return "Too many tries. Please wait a little and try again.";
    }
    if (error.code === "network_error") {
      return "Cannot reach the server. Check your internet and try again.";
    }
  }
  return "Something went wrong. Please try again.";
}

export function ChangePasswordForm() {
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    mode: "onBlur",
  });

  async function onSubmit(values: ChangePasswordValues) {
    setProblem(null);
    setDone(false);
    try {
      await changeMyPassword({
        current_password: values.current,
        new_password: values.password,
      });
      reset();
      setDone(true);
      // Django cancelled every old ticket, so sign out here and go to login.
      window.setTimeout(async () => {
        try {
          await fetch("/api/session/logout", { method: "POST" });
        } finally {
          window.location.assign("/login");
        }
      }, 2000);
    } catch (error) {
      setProblem(problemFor(error));
    }
  }

  return (
    <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6">
      <h1 className="text-2xl font-bold text-text">Change my password</h1>
      <p className="mt-2 text-sm text-text-muted">
        Type your current password, then choose a new one.
      </p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-6 flex flex-col gap-4"
      >
        <FormField
          label="Current password"
          type="password"
          autoComplete="current-password"
          error={errors.current?.message}
          {...register("current")}
        />
        <FormField
          label="New password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <FormField
          label="Type the new password again"
          type="password"
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register("confirm")}
        />
        <Button type="submit" loading={isSubmitting}>
          Save new password
        </Button>
      </form>

      {done && (
        <p role="status" className="mt-4 text-sm text-success">
          Your password has been changed. Taking you to sign in with the new password...
        </p>
      )}
      {problem && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {problem}
        </p>
      )}
    </div>
  );
}