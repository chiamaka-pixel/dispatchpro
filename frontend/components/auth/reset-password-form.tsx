"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ApiError, confirmPasswordReset } from "../../lib/api";
import {
  resetPasswordSchema,
  type ResetPasswordValues,
} from "../../lib/schemas/auth";
import { Button } from "../ui/button";
import { FormField } from "../ui/form-field";

type Problem = { text: string; askForNewLink: boolean };

function problemFor(error: unknown): Problem {
  if (error instanceof ApiError) {
    if (error.code === "invalid_reset_link") {
      return {
        text: "This link has expired or was already used.",
        askForNewLink: true,
      };
    }
    if (error.code === "weak_password") {
      // Django explains what is wrong with the password.
      return { text: error.message, askForNewLink: false };
    }
    if (error.status === 429) {
      return {
        text: "Too many tries with this link. Please ask for a new link.",
        askForNewLink: true,
      };
    }
    if (error.code === "network_error") {
      return {
        text: "Cannot reach the server. Check your internet and try again.",
        askForNewLink: false,
      };
    }
  }
  return {
    text: "Something went wrong. Please try again.",
    askForNewLink: false,
  };
}

export function ResetPasswordForm() {
  const params = useParams<{ uid: string; token: string }>();
  const uid = typeof params.uid === "string" ? params.uid : "";
  const token = typeof params.token === "string" ? params.token : "";

  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: "onBlur",
  });

  async function onSubmit(values: ResetPasswordValues) {
    setProblem(null);
    try {
      await confirmPasswordReset({ uid, token, password: values.password });
      setDone(true);
    } catch (error) {
      setProblem(problemFor(error));
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-6">
        <h1 className="text-2xl font-bold text-text">Choose a new password</h1>

        {done ? (
          <>
            <p role="status" className="mt-4 text-sm text-success">
              Your password has been changed.
            </p>
            <p className="mt-4 text-sm text-text">
              <Link href="/login" className="underline">
                Go to sign in
              </Link>
            </p>
          </>
        ) : (
          <>
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="mt-6 flex flex-col gap-4"
            >
              <FormField
                label="New password"
                type="password"
                autoComplete="new-password"
                error={errors.password?.message}
                {...register("password")}
              />
              <FormField
                label="Type it again"
                type="password"
                autoComplete="new-password"
                error={errors.confirm?.message}
                {...register("confirm")}
              />
              <Button type="submit" loading={isSubmitting}>
                Save password
              </Button>
            </form>

            {problem && (
              <div role="alert" className="mt-4 text-sm text-danger">
                <p>{problem.text}</p>
                {problem.askForNewLink && (
                  <p className="mt-2">
                    <Link href="/forgot-password" className="underline">
                      Ask for a new link
                    </Link>
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}