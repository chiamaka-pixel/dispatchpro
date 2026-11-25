"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useEditJob } from "../../hooks/use-jobs";
import { ApiError } from "../../lib/api";
import {
  jobSchema,
  toEditPayload,
  type JobFormValues,
} from "../../lib/schemas/job";
import type { JobDetail } from "../../lib/types/jobs";
import { Button } from "../ui/button";
import { FormField } from "../ui/form-field";

const FIELD_NAMES = Object.keys(jobSchema.shape) as Array<keyof JobFormValues>;

// Django puts validation problems under `details`, keyed by field name.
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

function startingValues(job: JobDetail): JobFormValues {
  return {
    pickup_address: job.pickup_address,
    pickup_contact_name: job.pickup_contact_name,
    pickup_phone: job.pickup_phone,
    dropoff_address: job.dropoff_address,
    dropoff_contact_name: job.dropoff_contact_name,
    dropoff_phone: job.dropoff_phone,
    package_description: job.package_description,
    weight_kg: job.weight_kg,
    distance_km: job.distance_km ?? "",
    delivery_fee: job.delivery_fee ?? "",
  };
}

export function EditJobForm({
  job,
  onClose,
}: {
  job: JobDetail;
  onClose: () => void;
}) {
  const router = useRouter();
  const edit = useEditJob(job.id);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<JobFormValues>({
    resolver: zodResolver(jobSchema),
    mode: "onBlur",
    defaultValues: startingValues(job),
  });

  async function onSubmit(values: JobFormValues) {
    setFormError(null);
    try {
      await edit.mutateAsync(toEditPayload(values));
      onClose();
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
        if (error.status === 403 || error.status === 409) {
          setFormError(error.message);
          return;
        }
        if (error.code === "network_error") {
          setFormError(
            "Cannot reach the server. Check your internet and try again.",
          );
          return;
        }
      }
      setFormError("Something went wrong. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      <p className="text-sm text-text-muted">
        Fix the facts of this delivery. Every change is written in the job
        history. The status and the driver are not changed here.
      </p>

      <fieldset className="space-y-4">
        <legend className="text-base font-semibold text-text">Pickup</legend>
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
            {...register("pickup_phone")}
            error={errors.pickup_phone?.message}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-base font-semibold text-text">Drop-off</legend>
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
            {...register("dropoff_phone")}
            error={errors.dropoff_phone?.message}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-base font-semibold text-text">Package</legend>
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
            {...register("weight_kg")}
            error={errors.weight_kg?.message}
          />
          <FormField
            label="Distance (km), optional"
            inputMode="decimal"
            {...register("distance_km")}
            error={errors.distance_km?.message}
          />
        </div>
        <FormField
          label="Delivery fee (naira), optional"
          inputMode="decimal"
          {...register("delivery_fee")}
          error={errors.delivery_fee?.message}
        />
      </fieldset>

      {formError && (
        <p role="alert" className="text-sm text-danger">
          {formError}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" loading={edit.isPending}>
          {edit.isPending ? "Saving..." : "Save changes"}
        </Button>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-11 items-center justify-center rounded-md px-4 text-base font-semibold text-text-muted transition-colors hover:text-text"
        >
          Go back
        </button>
      </div>
    </form>
  );
}