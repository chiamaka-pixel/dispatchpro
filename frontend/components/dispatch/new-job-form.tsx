"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useCreateJob } from "../../hooks/use-jobs";
import { ApiError } from "../../lib/api";
import {
  jobSchema,
  toPayload,
  type JobFormValues,
} from "../../lib/schemas/job";
import { Button } from "../ui/button";
import { FormField } from "../ui/form-field";

const FIELD_NAMES = Object.keys(jobSchema.shape) as Array<keyof JobFormValues>;

// The API puts validation problems under `details`, keyed by field name.
function fieldErrorsFrom(details: unknown) {
  const found: Partial<Record<keyof JobFormValues, string>> = {};
  if (typeof details !== "object" || details === null) return found;
  for (const name of FIELD_NAMES) {
    const value = (details as Record<string, unknown>)[name];
    const first = Array.isArray(value) ? value[0] : value;
    if (typeof first === "string") found[name] = first;
  }
  return found;
}

export function NewJobForm({ initialValues }: { initialValues?: JobFormValues }) {
  const router = useRouter();
  const create = useCreateJob();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<JobFormValues>({
    resolver: zodResolver(jobSchema),
    mode: "onBlur",
    defaultValues: initialValues ?? {
      pickup_address: "",
      pickup_contact_name: "",
      pickup_phone: "",
      dropoff_address: "",
      dropoff_contact_name: "",
      dropoff_phone: "",
      package_description: "",
      weight_kg: "",
      distance_km: "",
      delivery_fee: "",
    },
  });

  async function onSubmit(values: JobFormValues) {
    setFormError(null);
    try {
      await create.mutateAsync(toPayload(values));
      router.push("/dispatch");
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 401) {
          router.replace("/login");
          return;
        }
        if (error.status === 400) {
          const fields = fieldErrorsFrom(error.details);
          const names = Object.keys(fields) as Array<keyof JobFormValues>;
          for (const name of names) {
            setError(name, { message: fields[name] });
          }
          setFormError(
            names.length > 0
              ? "Please fix the marked fields and try again."
              : error.message,
          );
          return;
        }
        if (error.code === "network_error") {
          setFormError(
            "Cannot reach the server. Check your internet and try again.",
          );
          return;
        }
        if (error.status === 403) {
          setFormError("You are not allowed to create jobs.");
          return;
        }
      }
      setFormError("Something went wrong. Please try again.");
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-8 rounded-xl border border-border bg-surface p-6"
    >
      <fieldset className="space-y-4">
        <legend className="text-lg font-semibold text-text">Pickup</legend>
        <FormField
          label="Address"
          autoComplete="off"
          {...register("pickup_address")}
          error={errors.pickup_address?.message}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Contact name"
            autoComplete="off"
            {...register("pickup_contact_name")}
            error={errors.pickup_contact_name?.message}
          />
          <FormField
            label="Phone"
            type="tel"
            inputMode="tel"
            placeholder="0801 234 5678"
            {...register("pickup_phone")}
            error={errors.pickup_phone?.message}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-lg font-semibold text-text">Drop-off</legend>
        <FormField
          label="Address"
          autoComplete="off"
          {...register("dropoff_address")}
          error={errors.dropoff_address?.message}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Contact name"
            autoComplete="off"
            {...register("dropoff_contact_name")}
            error={errors.dropoff_contact_name?.message}
          />
          <FormField
            label="Phone"
            type="tel"
            inputMode="tel"
            placeholder="0801 234 5678"
            {...register("dropoff_phone")}
            error={errors.dropoff_phone?.message}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-lg font-semibold text-text">Package</legend>
        <FormField
          label="Description"
          autoComplete="off"
          {...register("package_description")}
          error={errors.package_description?.message}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Weight (kg)"
            inputMode="decimal"
            placeholder="2.5"
            {...register("weight_kg")}
            error={errors.weight_kg?.message}
          />
          <FormField
            label="Distance (km), optional"
            inputMode="decimal"
            placeholder="12"
            {...register("distance_km")}
            error={errors.distance_km?.message}
          />
        </div>
        <FormField
          label="Delivery fee (naira), optional"
          inputMode="decimal"
          placeholder="2500"
          {...register("delivery_fee")}
          error={errors.delivery_fee?.message}
        />
      </fieldset>

      {formError && (
        <p role="alert" className="text-sm text-danger">
          {formError}
        </p>
      )}

      <div className="flex items-center gap-4">
        <Button type="submit" loading={create.isPending}>
          {create.isPending ? "Creating..." : "Create job"}
        </Button>
        <Link href="/dispatch" className="text-sm text-text-muted hover:text-text">
          Cancel
        </Link>
      </div>
    </form>
  );
}