import type { Metadata } from "next";
import {
  Instrument_Sans,
  Plus_Jakarta_Sans,
  Spline_Sans_Mono,
} from "next/font/google";

import {
  ContactSection,
  Features,
  HandoverStrip,
  Hero,
} from "../components/site/home-sections";
import { HowItWorks, Faq } from "../components/site/how-it-works-faq";
import { SiteFooter } from "../components/site/site-footer";
import { SiteHeader } from "../components/site/site-header";

const instrument = Instrument_Sans({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-instrument",
  display: "swap",
});
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});
const spline = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-spline",
  display: "swap",
});

export const metadata: Metadata = {
  title: "DispatchPro — Manage deliveries, drivers and dispatch operations",
  description:
    "Create and assign jobs, let drivers update deliveries from their phones, and see every delivery on one live board.",
};

export default function HomePage() {
  return (
    <div
      className={`${instrument.variable} ${jakarta.variable} ${spline.variable} flex min-h-screen flex-col bg-hp-surface font-hp-body text-hp-text antialiased selection:bg-hp-amber selection:text-hp-on-amber`}
    >
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <Features />
        <HowItWorks />
        <Faq />
        <HandoverStrip />
        <ContactSection />
      </main>
      <SiteFooter />
    </div>
  );
}