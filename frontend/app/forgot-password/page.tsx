"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "../../components/ui/button";
import { FormField } from "../../components/ui/form-field";
import { ApiError, requestPasswordReset } from "../../lib/api";
import {
  forgotPasswordSchema,
  type ForgotPasswordValues,
} from "../../lib/schemas/auth";

function friendlyError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) {
      return "Too many tries. Please wait a while and try again.";
    }
    if (error.code === "network_error") {
      return "Cannot reach the server. Check your internet and try again.";
    }
  }
  return "Something went wrong. Please try again.";
}

export default function ForgotPasswordPage() {
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: "onBlur",
  });

  async function onSubmit(values: ForgotPasswordValues) {
    setServerError(null);
    try {
      // The answer is the same whether the email has an account or not.
      const result = await requestPasswordReset(values.email);
      setSentMessage(result.message);
    } catch (error) {
      setServerError(friendlyError(error));
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-6">
        <h1 className="text-2xl font-bold text-text">Forgot password</h1>
        <p className="mt-1 text-sm text-text-muted">
          Enter your email and we will send you a link.
        </p>

        {sentMessage ? (
          <p role="status" className="mt-6 text-sm text-success">
            {sentMessage}
          </p>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="mt-6 flex flex-col gap-4"
          >
            <FormField
              label="Email"
              type="email"
              autoComplete="email"
              error={errors.email?.message}
              {...register("email")}
            />
            <Button type="submit" loading={isSubmitting}>
              Send link
            </Button>
          </form>
        )}

        {serverError && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {serverError}
          </p>
        )}

        <p className="mt-6 text-sm text-text-muted">
          <Link href="/login" className="underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}