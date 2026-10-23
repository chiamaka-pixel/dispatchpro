"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "../../components/ui/button";
import { FormField } from "../../components/ui/form-field";
import { ApiError, login } from "../../lib/api";
import { loginSchema, type LoginValues } from "../../lib/schemas/auth";

export default function LoginPage() {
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
      await login(values.email, values.password);
      // We do not keep the tokens yet. Step 6 decides where to keep them safely.
      setLoggedIn(true);
    } catch (error) {
      if (error instanceof ApiError) {
        setServerError(error.message);
      } else {
        setServerError("Something went wrong. Please try again.");
      }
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

        {serverError && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {serverError}
          </p>
        )}

        {loggedIn && (
          <p role="status" className="mt-4 text-sm text-success">
            The server accepted your email and password.
          </p>
        )}
      </div>
    </main>
  );
}