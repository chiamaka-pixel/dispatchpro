"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import {
  acceptInvitation,
  ApiError,
  lookupInvitation,
  type InvitationInfo,
} from "../../lib/api";
import {
  acceptInviteSchema,
  type AcceptInviteValues,
} from "../../lib/schemas/auth";
import { Button } from "../ui/button";
import { FormField } from "../ui/form-field";

type LinkState =
  | { status: "loading" }
  | { status: "ready"; info: InvitationInfo }
  | { status: "bad" }
  | { status: "offline" };

const ROLE_WORDS: Record<string, string> = {
  admin: "an admin",
  dispatcher: "a dispatcher",
  driver: "a driver",
};

function Card({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-6">
        {children}
      </div>
    </main>
  );
}

export function AcceptInviteForm() {
  const params = useParams<{ token: string }>();
  const token = typeof params.token === "string" ? params.token : "";

  const [link, setLink] = useState<LinkState>({ status: "loading" });
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AcceptInviteValues>({
    resolver: zodResolver(acceptInviteSchema),
    mode: "onBlur",
    defaultValues: { full_name: "", phone: "", password: "", confirm: "" },
  });

  // Ask the server whether this link is good, and whose it is.
  useEffect(() => {
    let cancelled = false;
    lookupInvitation(token)
      .then((info) => {
        if (!cancelled) setLink({ status: "ready", info });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const offline =
          error instanceof ApiError &&
          (error.code === "network_error" || error.status >= 500);
        setLink({ status: offline ? "offline" : "bad" });
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function onSubmit(values: AcceptInviteValues) {
    setProblem(null);
    try {
      await acceptInvitation({
        token,
        full_name: values.full_name,
        phone: values.phone,
        password: values.password,
      });
      setDone(true);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === "invalid_invitation") {
          setLink({ status: "bad" });
          return;
        }
        if (error.code === "weak_password") {
          // Django explains what is wrong with the password.
          setProblem(error.message);
          return;
        }
        if (error.status === 429) {
          setProblem("Too many tries. Please wait a minute and try again.");
          return;
        }
        if (error.code === "network_error") {
          setProblem(
            "Cannot reach the server. Check your internet and try again.",
          );
          return;
        }
        if ("phone" in error.details) {
          setError("phone", {
            message: "Enter a Nigerian phone number like 0801 234 5678.",
          });
          return;
        }
      }
      setProblem("Something went wrong. Please try again.");
    }
  }

  if (link.status === "loading") {
    return (
      <Card>
        <p role="status" className="text-sm text-text-muted">
          Checking your link...
        </p>
      </Card>
    );
  }

  if (link.status === "bad") {
    return (
      <Card>
        <h1 className="text-2xl font-bold text-text">Link cannot be used</h1>
        <p role="alert" className="mt-4 text-sm text-danger">
          This link has expired, was already used, or is not correct. Ask your
          company admin to send you a new one.
        </p>
        <p className="mt-6 text-sm text-text-muted">
          <Link href="/login" className="underline">
            Go to sign in
          </Link>
        </p>
      </Card>
    );
  }

  if (link.status === "offline") {
    return (
      <Card>
        <h1 className="text-2xl font-bold text-text">Cannot check your link</h1>
        <p role="alert" className="mt-4 text-sm text-danger">
          Cannot reach the server right now. Check your internet and open the
          link again in a moment.
        </p>
      </Card>
    );
  }

  const { info } = link;

  if (done) {
    return (
      <Card>
        <h1 className="text-2xl font-bold text-text">Your account is ready</h1>
        <p role="status" className="mt-4 text-sm text-success">
          You can now sign in with {info.email}.
        </p>
        <p className="mt-4 text-sm text-text">
          <Link href="/login" className="underline">
            Go to sign in
          </Link>
        </p>
      </Card>
    );
  }

  return (
    <Card>
      <h1 className="text-2xl font-bold text-text">Create your account</h1>
      <p className="mt-1 text-sm text-text-muted">
        You have been invited to join {info.company_name} as{" "}
        {ROLE_WORDS[info.role] ?? "a team member"}.
      </p>
      <p className="mt-3 text-sm text-text">
        Email: <span className="font-medium">{info.email}</span>
      </p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-6 flex flex-col gap-4"
      >
        <FormField
          label="Full name"
          autoComplete="name"
          error={errors.full_name?.message}
          {...register("full_name")}
        />
        <FormField
          label="Phone number"
          type="tel"
          autoComplete="tel"
          helper="Optional. Example: 0801 234 5678"
          error={errors.phone?.message}
          {...register("phone")}
        />
        <FormField
          label="Password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <FormField
          label="Type the password again"
          type="password"
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register("confirm")}
        />
        <Button type="submit" loading={isSubmitting}>
          Create account
        </Button>
      </form>

      {problem && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {problem}
        </p>
      )}
    </Card>
  );
}