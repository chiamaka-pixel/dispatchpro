"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "../../components/ui/button";
import { FormField } from "../../components/ui/form-field";
import { loginSchema, type LoginValues } from "../../lib/schemas/auth";

export default function LoginPage() {
  const [formIsValid, setFormIsValid] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onBlur",
  });

  async function onSubmit() {
    // Step 5 connects this form to the API. For now we only show that the
    // validation passed.
    setFormIsValid(true);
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

        {formIsValid && (
          <p role="status" className="mt-4 text-sm text-success">
            The form is valid. Connecting to the server comes in the next step.
          </p>
        )}
      </div>
    </main>
  );
}