import Link from "next/link";
import type { ReactNode } from "react";

const H2 =
  "font-hp-display text-[26px] font-bold leading-8 tracking-[-0.25px] text-hp-text md:text-4xl md:leading-[44px] md:tracking-[-0.5px]";

const STEPS = [
  {
    title: "Your company gets an account",
    text: "We set up your company. Accounts are invite-only, so only the people you choose can sign in.",
  },
  {
    title: "Invite your team",
    text: "Add dispatchers and drivers by invitation. Drivers use the app on their phone browser.",
  },
  {
    title: "Create and assign deliveries",
    text: "Create a job, assign a rider, and follow it from pickup to delivery. Failed deliveries keep their reason.",
  },
  {
    title: "Customers track with a code",
    text: "Every delivery gets a tracking code. Your customer enters it on the Track page, no account needed.",
  },
];

const QUESTIONS: { question: string; answer: ReactNode }[] = [
  {
    question: "Who is DispatchPro for?",
    answer:
      "Delivery companies and online sellers in Nigeria that run their own riders and want to manage jobs, drivers and dispatch from one place.",
  },
  {
    question: "How do I get started?",
    answer:
      "Send us a message with the form below, or call us. We will set up your company and invite your first admin.",
  },
  {
    question: "Do my customers need an account?",
    answer:
      "No. They only need the tracking code, and they can check the status on the Track page.",
  },
  {
    question: "Can my riders use it on their phones?",
    answer:
      "Yes. Riders sign in on their phone browser and see only the jobs assigned to them.",
  },
  {
    question: "Is our data private?",
    answer: (
      <>
        Each company only ever sees its own data. Read the{" "}
        <Link href="/privacy" className="text-hp-amber hover:underline">
          Privacy page
        </Link>{" "}
        for details.
      </>
    ),
  },
  {
    question: "What does it cost?",
    answer: "Contact us and we will explain the options.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-16 border-t border-hp-line py-20"
    >
      <div className="mx-auto max-w-6xl px-6">
        <h2 className={`${H2} mb-8 max-w-xl`}>How it works</h2>
        <ol className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="flex flex-col gap-3 rounded-2xl border border-hp-line bg-hp-surface-low p-6"
            >
              <span
                aria-hidden="true"
                className="inline-flex size-9 items-center justify-center rounded-full bg-hp-amber font-hp-display text-base font-semibold text-hp-on-amber"
              >
                {index + 1}
              </span>
              <h3 className="font-hp-display text-lg font-semibold leading-7 text-hp-text">
                {step.title}
              </h3>
              <p className="text-[15px] leading-6 text-hp-text-muted">
                {step.text}
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-8">
          <Link
            href="/track"
            className="inline-flex min-h-11 items-center font-semibold text-hp-amber hover:underline"
          >
            Track a delivery
          </Link>
        </p>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-16 border-t border-hp-line py-20">
      <div className="mx-auto max-w-6xl px-6">
        <h2 className={`${H2} mb-8 max-w-xl`}>Questions</h2>
        <div className="max-w-3xl space-y-3">
          {QUESTIONS.map((item) => (
            <details
              key={item.question}
              className="group rounded-xl border border-hp-line bg-hp-surface-low"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-4 py-3 text-base font-semibold text-hp-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hp-amber [&::-webkit-details-marker]:hidden">
                {item.question}
                <span
                  aria-hidden="true"
                  className="shrink-0 font-hp-display text-2xl leading-none text-hp-amber transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <div className="px-4 pb-4 text-[15px] leading-6 text-hp-text-muted">
                {item.answer}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}