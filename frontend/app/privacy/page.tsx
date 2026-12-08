import type { Metadata } from "next";
import Link from "next/link";

import { SITE } from "../../lib/site";

export const metadata: Metadata = {
  title: `Privacy notice | ${SITE.name}`,
};

// The person or business that runs the service. Change it if a registered
// business name is used later.
const OPERATOR = "Chiamaka Julia Kenneth";
const UPDATED = "8 December 2026";

type Section = { title: string; paragraphs?: string[]; bullets?: string[] };

const SECTIONS: Section[] = [
  {
    title: "Who we are",
    paragraphs: [
      `${SITE.name} is a web service that helps delivery companies manage deliveries, drivers and dispatch. It is run by ${OPERATOR}.`,
      `You can reach us at ${SITE.email} or ${SITE.phoneDisplay}.`,
      "We have two roles. For this website's contact form and for our own accounts, we decide why and how your data is used. For the deliveries that a delivery company enters into the service, that company decides what to enter and why, and we only store and show it for them.",
    ],
  },
  {
    title: "What we collect",
    bullets: [
      "Contact form: your name, company, phone or email, and your message. We keep it so we can reply, and we email a copy to our team.",
      "Accounts: name, email address, phone number (optional) and role. Your password is stored only in a scrambled form that we cannot read.",
      "Deliveries entered by a delivery company: names, phone numbers and addresses of the sender and the receiver, a short description of the package, the delivery status and its history, and which staff member handled it.",
      "Your internet address (IP address). We use it to stop abuse, for example too many tries in a short time. We also save it with each contact message.",
      "Tracking page: when someone enters a tracking code, we show the status, the times, the delivery company name and its support phone. We do not show names, phone numbers or addresses there.",
    ],
  },
  {
    title: "Why we use it",
    bullets: [
      "To reply to your message.",
      "To let delivery companies and their staff sign in and do their work.",
      "To show a customer where their delivery is.",
      "To keep the service safe and stop abuse.",
    ],
    paragraphs: ["We do not sell your data and we do not use it for advertising."],
  },
  {
    title: "Who receives it, and where it is kept",
    paragraphs: [
      "We use service providers to run the service: for hosting the website and the server, for the database, and for sending email. These providers keep data on servers outside Nigeria, for example in Europe or the USA. We choose providers that protect data, and we share only what they need to do their job.",
    ],
  },
  {
    title: "How long we keep it",
    bullets: [
      "Contact messages: only as long as we need them to answer you and to keep our business records. You can ask us to delete yours.",
      "Delivery records: for as long as the delivery company keeps its account with us. The company decides what it needs to keep.",
    ],
  },
  {
    title: "Your rights",
    paragraphs: [
      `You can ask us to show you your data, correct it, delete it, or stop using it for a purpose. You can also take back a permission you gave us. Write to ${SITE.email}.`,
      "If your data is in a delivery record (for example you received a parcel), please ask the delivery company first. If you are not happy with how your data is handled, you have the right to complain to the Nigeria Data Protection Commission.",
    ],
  },
  {
    title: "How we protect it",
    bullets: [
      "Passwords are stored scrambled, and sign-in is protected against too many guesses.",
      "Each delivery company can only see its own data.",
      "The website uses an encrypted connection (HTTPS).",
      "Only people invited by a company admin can create an account.",
    ],
    paragraphs: [
      "No service can promise perfect safety. If a problem affects your data, we will tell the people and the authorities as the law requires.",
    ],
  },
  {
    title: "Children",
    paragraphs: [
      `${SITE.name} is for businesses and their staff. It is not meant for people under 18.`,
    ],
  },
  {
    title: "Changes",
    paragraphs: [
      "We may update this notice when the service changes. The date at the top shows when it was last updated.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          href="/"
          className="text-sm font-semibold text-amber-400 hover:text-amber-300"
        >
          &larr; {SITE.name}
        </Link>

        <h1 className="mt-8 text-3xl font-bold tracking-tight">
          Privacy notice
        </h1>
        <p className="mt-2 text-sm text-zinc-400">Last updated: {UPDATED}</p>

        <div className="mt-8 space-y-8">
          {SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="text-lg font-semibold text-amber-400">
                {section.title}
              </h2>
              {section.paragraphs?.map((text) => (
                <p key={text} className="mt-3 leading-relaxed text-zinc-300">
                  {text}
                </p>
              ))}
              {section.bullets && (
                <ul className="mt-3 list-disc space-y-2 pl-5 text-zinc-300">
                  {section.bullets.map((text) => (
                    <li key={text} className="leading-relaxed">
                      {text}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}