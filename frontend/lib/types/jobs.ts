// What the jobs API sends. Hand-written for now; replace with types
// generated from the API schema later (see Known problems).
export type DriverSummary = {
  id: number;
  full_name: string;
  availability: string;
};

export type Job = {
  id: number;
  tracking_code: string;
  status: string;
  pickup_address: string;
  pickup_contact_name: string;
  pickup_phone: string;
  dropoff_address: string;
  dropoff_contact_name: string;
  dropoff_phone: string;
  package_description: string;
  weight_kg: string;
  distance_km: string | null;
  // Money. Django leaves it out for drivers, so it may be missing.
  delivery_fee?: string | null;
  driver: DriverSummary | null;
  attempt_number: number;
  scheduled_for: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Page<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

export type JobSummary = {
  total: number;
  in_transit: number;
  delivered_today: number;
  failed_today: number;
};


export type Driver = {
  id: number;
  full_name: string;
  phone: string;
  availability: string;
  active_jobs: number;
};

export type JobEvent = {
  id: number;
  from_status: string | null;
  to_status: string;
  actor_name: string | null;
  note: string;
  failure_reason: string | null;
  created_at: string;
};

export type JobDetail = Job & {
  events: JobEvent[];
};