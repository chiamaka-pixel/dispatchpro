import Image from "next/image";
import Link from "next/link";
import type { ComponentType } from "react";

import { SITE } from "../../lib/site";
import { PRIMARY_BTN, SECONDARY_BTN } from "./buttons";
import { ContactForm } from "./contact-form";
import {
  ChatIcon,
  ClipboardPlusIcon,
  DashboardIcon,
  MailIcon,
  PhoneIcon,
  ReturnIcon,
  SmartphoneIcon,
} from "./icons";

type IconType = ComponentType<{ className?: string }>;

const H2 =
  "font-hp-display text-[26px] font-bold leading-8 tracking-[-0.25px] text-hp-text md:text-4xl md:leading-[44px] md:tracking-[-0.5px]";

// Sample data only. Not real customers or jobs.
const BOARD = [
  {
    code: "DP-408",
    route: "Lekki Phase 1 to Victoria Island",
    rider: "Tunde A.",
    status: "Delivered",
    style: "bg-hp-success-container text-hp-on-success-container",
  },
  {
    code: "DP-409",
    route: "Yaba to Ikeja",
    rider: "Chinedu O.",
    status: "In transit",
    style: "bg-hp-amber text-hp-on-amber",
  },
  {
    code: "DP-410",
    route: "Surulere to Ikoyi",
    rider: "Musa K.",
    status: "Pending",
    style: "bg-hp-amber-container text-hp-on-amber-container",
  },
] as const;

const FEATURES: { icon: IconType; title: string; text: string }[] = [
  {
    icon: ClipboardPlusIcon,
    title: "Create and assign delivery jobs",
    text: "Add pickup and drop-off addresses and assign a rider right away.",
  },
  {
    icon: SmartphoneIcon,
    title: "Drivers update deliveries from their phones",
    text: "Riders accept jobs, mark pickups, and confirm drop-offs without calling the office.",
  },
  {
    icon: DashboardIcon,
    title: "One live board with every job's status",
    text: "See which parcels are pending, in transit, or delivered on a single screen.",
  },
  {
    icon: ReturnIcon,
    title: "Failed deliveries with a reason, then retry or return",
    text: "Riders log why a drop-off failed so your team can schedule a retry or return.",
  },
];

const STEPS = [
  "A dispatcher creates a job and assigns a driver.",
  "The driver accepts, picks up and delivers from their phone.",
  "You see every update on the board.",
];

const CONTACTS: {
  icon: IconType;
  title: string;
  detail: string;
  href: string;
  external?: boolean;
}[] = [
  {
    icon: PhoneIcon,
    title: "Call us",
    detail: SITE.phoneDisplay,
    href: SITE.phoneLink,
  },
  {
    icon: ChatIcon,
    title: "Chat on WhatsApp",
    detail: SITE.phoneDisplay,
    href: SITE.whatsappLink,
    external: true,
  },
  {
    icon: MailIcon,
    title: "Email us",
    detail: SITE.email,
    href: `mailto:${SITE.email}`,
  },
];

function BoardCard() {
  return (
    <div className="rounded-2xl border border-hp-line bg-hp-surface-low p-6 shadow-2xl md:col-span-7">
      <div className="mb-4 flex items-center justify-between gap-4 border-b border-hp-line pb-2">
        <div className="flex items-center gap-2">
          <DashboardIcon className="size-5 text-hp-amber" />
          <span className="text-base font-semibold text-hp-text">
            Live dispatch board
          </span>
        </div>
        <span className="text-xs font-medium text-hp-text-muted">
          Sample data
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {BOARD.map((job) => (
          <li
            key={job.code}
            className="flex items-center justify-between gap-4 rounded-[10px] border border-hp-line bg-hp-surface-mid px-4 py-2"
          >
            <div className="flex min-w-0 items-center gap-4">
              <span className="font-hp-mono text-xs font-medium text-hp-amber">
                {job.code}
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-[13px] font-semibold leading-[18px] text-hp-text">
                  {job.route}
                </span>
                <span className="text-[13px] leading-5 text-hp-text-muted">
                  Rider: {job.rider}
                </span>
              </div>
            </div>
            <span
              className={`${job.style} shrink-0 rounded-full px-2 py-1 text-xs font-medium`}
            >
              {job.status}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function DriverCard() {
  return (
    <div className="flex md:col-span-5 md:justify-end">
      <div className="w-full rounded-[20px] border border-hp-outline bg-hp-surface-low p-4 shadow-2xl md:max-w-xs">
        <div className="mb-4 flex items-center justify-between border-b border-hp-line pb-2">
          <div className="flex items-center gap-1">
            <SmartphoneIcon className="size-5 text-hp-amber" />
            <span className="text-[13px] font-semibold text-hp-text">
              Driver app
            </span>
          </div>
          <span className="text-xs font-medium text-hp-text-muted">
            Sample data
          </span>
        </div>
        <div className="flex flex-col gap-4 rounded-2xl border border-hp-line bg-hp-surface-mid p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-hp-mono text-xs font-medium text-hp-amber">
              DP-410
            </span>
            <span className="rounded-full bg-hp-amber-container px-2 py-1 text-xs font-medium text-hp-on-amber-container">
              Pending
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-base font-semibold text-hp-text">
              Surulere to Ikoyi
            </p>
            <p className="text-[13px] leading-5 text-hp-text-muted">
              Pickup: Bode Thomas St
            </p>
            <p className="text-[13px] leading-5 text-hp-text-muted">
              Drop-off: Bourdillon Rd
            </p>
          </div>
          {/* A picture of the buttons, not real buttons. */}
          <div aria-hidden="true" className="grid grid-cols-2 gap-2 pt-1">
            <span className="rounded-md bg-hp-amber px-4 py-2 text-center text-[13px] font-semibold text-hp-on-amber">
              Accept
            </span>
            <span className="rounded-md border border-hp-outline px-4 py-2 text-center text-[13px] font-semibold text-hp-text">
              Picked up
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="mx-auto max-w-6xl px-6 pb-20 pt-12">
      <div className="mx-auto mb-8 flex max-w-3xl flex-col items-center gap-6 text-center">
        <h1 className="text-balance font-hp-display text-[32px] font-bold leading-[38px] tracking-[-0.5px] text-hp-text md:text-[52px] md:leading-[60px] md:tracking-[-1px]">
          Manage deliveries, drivers and dispatch operations from one place
        </h1>
        <p className="max-w-2xl text-pretty text-lg leading-7 text-hp-text-muted">
          Create and assign jobs, let drivers update deliveries from their
          phones, and see every delivery on one live board.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
          <a href="#contact" className={PRIMARY_BTN}>
            Request access
          </a>
          <Link href="/login" className={SECONDARY_BTN}>
            Sign in
          </Link>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-[20px] border border-hp-line bg-hp-surface-low">
        <div className="relative h-72 md:h-[520px]">
          <Image
            src={SITE.heroImage}
            alt="Delivery rider on a motorbike carrying a cardboard parcel box in golden-hour city traffic"
            fill
            priority
            sizes="(min-width: 1152px) 1152px, 100vw"
            className="object-cover object-center"
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-linear-to-t from-hp-surface via-hp-surface/60 to-transparent"
        />
        <div className="relative z-10 grid grid-cols-1 items-end gap-6 p-4 md:-mt-64 md:grid-cols-12 md:p-6">
          <BoardCard />
          <DriverCard />
        </div>
      </div>
    </section>
  );
}

export function Features() {
  return (
    <section
      id="features"
      className="scroll-mt-16 border-t border-hp-line bg-hp-surface-low/40 py-20"
    >
      <div className="mx-auto max-w-6xl px-6">
        <h2 className={`${H2} mb-8 max-w-xl`}>What DispatchPro does</h2>
        <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-2">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="flex h-full flex-col gap-4 rounded-2xl border border-hp-line bg-hp-surface-low p-6"
            >
              <div className="inline-flex size-10 items-center justify-center rounded-xl bg-hp-amber-container text-hp-amber">
                <feature.icon className="size-6" />
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="text-lg font-semibold leading-[26px] text-hp-text">
                  {feature.title}
                </h3>
                <p className="text-[15px] leading-6 text-hp-text-muted">
                  {feature.text}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-16 border-t border-hp-line py-20"
    >
      <div className="mx-auto max-w-6xl px-6">
        <h2 className={`${H2} mb-8 max-w-xl`}>How it works</h2>
        <ol className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step}
              className="flex h-full flex-col gap-4 rounded-2xl border border-hp-line bg-hp-surface-low p-6"
            >
              <span className="inline-flex size-9 items-center justify-center rounded-full bg-hp-amber font-hp-display text-base font-semibold text-hp-on-amber">
                {index + 1}
              </span>
              <p className="text-pretty text-lg leading-7 text-hp-text">{step}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function HandoverStrip() {
  return (
    <section className="mx-auto max-w-6xl px-6 pb-20">
      <div className="relative h-64 overflow-hidden rounded-[20px] border border-hp-line bg-hp-surface-low md:h-[460px]">
        <Image
          src={SITE.handoverImage}
          alt="Delivery rider handing a parcel to a smiling customer at a gate"
          fill
          sizes="(min-width: 1152px) 1152px, 100vw"
          className="object-cover object-[50%_30%]"
        />
      </div>
    </section>
  );
}

export function ContactSection() {
  return (
    <section
      id="contact"
      className="scroll-mt-16 border-t border-hp-line bg-hp-surface-low/40 py-20"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-8 flex max-w-xl flex-col gap-2">
          <h2 className={H2}>Request access</h2>
          <p className="text-pretty text-lg leading-7 text-hp-text-muted">
            DispatchPro is invite-only for now. Tell us about your delivery
            company.
          </p>
        </div>
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ContactForm />
          </div>
          <div className="flex flex-col gap-4 lg:col-span-5">
            {CONTACTS.map((item) => (
              <a
                key={item.title}
                href={item.href}
                {...(item.external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="flex items-center gap-4 rounded-2xl border border-hp-line bg-hp-surface-low p-6 transition-colors hover:border-hp-amber focus-visible:outline-2 focus-visible:outline-hp-amber"
              >
                <div className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-hp-surface-mid text-hp-amber">
                  <item.icon className="size-6" />
                </div>
                <div className="flex min-w-0 flex-col">
                  <h3 className="text-base font-semibold text-hp-text">
                    {item.title}
                  </h3>
                  <p className="break-words text-[13px] leading-5 text-hp-text-muted">
                    {item.detail}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}