import { z } from "zod";

import { normalizePhone } from "../phone";

const PHONE_MESSAGE = "Enter a Nigerian phone number like 0801 234 5678";
const DECIMAL = /^\d+(\.\d{1,2})?$/;

const text = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} is too long`);

const phone = z
  .string()
  .trim()
  .refine((value) => normalizePhone(value) !== null, PHONE_MESSAGE);

// Every field in the form is text, because that is what an input gives us.
// toPayload() below turns it into what the API wants.
export const jobSchema = z.object({
  pickup_address: text("Pickup address", 300),
  pickup_contact_name: text("Contact name", 100),
  pickup_phone: phone,
  dropoff_address: text("Drop-off address", 300),
  dropoff_contact_name: text("Contact name", 100),
  dropoff_phone: phone,
  package_description: text("Package description", 300),
  weight_kg: z
    .string()
    .trim()
    .min(1, "Enter the weight in kg")
    .regex(DECIMAL, "Use a number with at most 2 decimals, like 2.5")
    .refine((value) => Number(value) > 0, "Weight must be more than 0")
    .refine((value) => Number(value) <= 9999, "Weight must be 9999 kg or less"),
  // Optional: an empty box is fine.
  distance_km: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || DECIMAL.test(value),
      "Use a number with at most 2 decimals, like 12.5",
    )
    .refine(
      (value) => value === "" || Number(value) <= 9999,
      "Distance must be 9999 km or less",
    ),
  // Optional money in naira: an empty box is fine.
  delivery_fee: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || DECIMAL.test(value),
      "Use a number with at most 2 decimals, like 2500 or 2500.50",
    )
    .refine(
      (value) => value === "" || Number(value) <= 99999999,
      "The fee is too large",
    ),
});

export type JobFormValues = z.infer<typeof jobSchema>;

// Exactly what we send to POST /jobs/. The server sets company, status,
// tracking code and driver; we never send them.
export type JobPayload = {
  pickup_address: string;
  pickup_contact_name: string;
  pickup_phone: string;
  dropoff_address: string;
  dropoff_contact_name: string;
  dropoff_phone: string;
  package_description: string;
  weight_kg: string;
  distance_km?: string;
  delivery_fee?: string;
};

export function toPayload(values: JobFormValues): JobPayload {
  const distance = values.distance_km.trim();
  const fee = values.delivery_fee.trim();
  return {
    pickup_address: values.pickup_address,
    pickup_contact_name: values.pickup_contact_name,
    pickup_phone: normalizePhone(values.pickup_phone) ?? values.pickup_phone,
    dropoff_address: values.dropoff_address,
    dropoff_contact_name: values.dropoff_contact_name,
    dropoff_phone: normalizePhone(values.dropoff_phone) ?? values.dropoff_phone,
    package_description: values.package_description,
    weight_kg: values.weight_kg,
    // An empty distance is left out completely, not sent as "".
    ...(distance ? { distance_km: distance } : {}),
    // An empty fee is left out completely, not sent as "".
    ...(fee ? { delivery_fee: fee } : {}),
  };
}

// Exactly what we send to POST /jobs/<id>/edit/. Empty boxes are sent as null,
// so a distance or a fee can be cleared. Django records every real change.
export type JobEditPayload = Omit<JobPayload, "distance_km" | "delivery_fee"> & {
  distance_km: string | null;
  delivery_fee: string | null;
};

export function toEditPayload(values: JobFormValues): JobEditPayload {
  const { distance_km, delivery_fee, ...rest } = toPayload(values);
  return {
    ...rest,
    distance_km: distance_km ?? null,
    delivery_fee: delivery_fee ?? null,
  };
}
