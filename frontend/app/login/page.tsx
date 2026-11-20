"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "../../components/ui/button";
import { FormField } from "../../components/ui/form-field";
import { ApiError, login } from "../../lib/api";
import { loginSchema, type LoginValues } from "../../lib/schemas/auth";

// Turns a server problem into kind words for the person using the app.
// We show the same message for a wrong email and a wrong password, so
// nobody can find out which emails have accounts.
function friendlyLoginError(error: unknown): string {
  if (error instanceof ApiError) {
        if (error.status === 429) {
      return "Too many attempts. Please wait a minute and try again.";
    }
    if (error.code === "authentication_failed") {
      return "Wrong email or password. Please try again.";
    }
    if (error.code === "network_error") {
      return "Cannot reach the server. Check your internet and try again.";
    }
    if (error.code === "no_access_area") {
      return error.message;
    }
    if (error.code === "config_error") {
      // This one is for you, the developer. It names the missing setting.
      return error.message;
    }
  }
  return "Something went wrong. Please try again.";
}

export default function LoginPage() {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onBlur",
  });

  async function onSubmit(values: LoginValues) {
    // Clear old messages before a new try.
    setServerError(null);
    setLoggedIn(false);

    try {
      const result = await login(values.email, values.password);
      setLoggedIn(true);
      // The server tells us which area this person's role opens.
      router.push(result.redirectTo);
    } catch (error) {
      setServerError(friendlyLoginError(error));
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-6">
        <h1 className="text-2xl font-bold text-text">Sign in</h1>
        <p className="mt-1 text-sm text-text-muted">to DispatchPro</p>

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
          <FormField
            label="Password"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register("password")}
          />
          <Button type="submit" loading={isSubmitting}>
            Sign in
          </Button>
        </form>

        <p className="mt-4 text-sm text-text-muted">
          <Link href="/forgot-password" className="underline">
            Forgot password?
          </Link>
        </p>

        {serverError && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {serverError}
          </p>
        )}

        {loggedIn && (
          <p role="status" className="mt-4 text-sm text-success">
            Signed in. Opening your page...
          </p>
        )}
      </div>
    </main>
  );
}