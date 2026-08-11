"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Clock, Search, Rocket } from "lucide-react";
import AtlasWall from "@/assets/welcome/AtlasWall.png";
import Logo from "@/assets/common/atlas-icon.png";
import { api } from "@/lib/api";

/* ── Intent content ──────────────────────────────────────── */

type Intent = "get-started" | "request-demo" | "enroll-now";

const intentContent: Record<
  Intent,
  { badge: string; title: string; subtitle: string; button: string }
> = {
  "get-started": {
    badge: "Get Started",
    title: "Let's set up your school.",
    subtitle:
      "Share your context and we'll help you launch the right Atlas setup for your institution.",
    button: "Submit Inquiry",
  },
  "request-demo": {
    badge: "Book a Demo",
    title: "See Atlas in action.",
    subtitle:
      "Tell us what you need and we'll schedule a walkthrough focused entirely on your goals.",
    button: "Request Demo",
  },
  "enroll-now": {
    badge: "Enroll Now",
    title: "Start your onboarding.",
    subtitle:
      "Complete this form so our team can guide your enrollment and launch timeline.",
    button: "Start Enrollment",
  },
};

const steps = [
  { icon: Search, text: "We review your requirements within 1 business day." },
  { icon: Clock, text: "We schedule a discovery call with your team." },
  { icon: Rocket, text: "We map rollout steps and your onboarding timeline." },
];

function normalizeIntent(value: string | null | undefined): Intent {
  if (value === "request-demo" || value === "book-demo") return "request-demo";
  if (value === "enroll-now") return "enroll-now";
  return "get-started";
}

const INTENT_TO_API: Record<Intent, string> = {
  "get-started": "GET_STARTED",
  "request-demo": "REQUEST_DEMO",
  "enroll-now": "ENROLL_NOW",
};

/* ── Input / label helpers ───────────────────────────────── */

const inputClass =
  "mt-1.5 w-full rounded-lg border border-white/8 bg-[#080F1A] px-3.5 py-2 text-[13px] text-white outline-none placeholder:text-[#243650] transition-colors focus:border-[#427AB5]";
const labelClass = "body-font text-[12px] font-medium text-white/80";

/* ── Component ───────────────────────────────────────────── */

export default function GetStartedForm({
  initialIntent,
}: {
  initialIntent?: string;
}) {
  const intent = normalizeIntent(initialIntent);
  const copy = useMemo(() => intentContent[intent], [intent]);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const form = new FormData(e.currentTarget);
    const get = (key: string) => String(form.get(key) ?? "").trim();

    setSubmitting(true);
    try {
      await api.post("/onboarding-requests", {
        intent: INTENT_TO_API[intent],
        fullName: get("fullName"),
        email: get("workEmail"),
        phone: get("phone"),
        organization: get("organization"),
        role: get("role"),
        schoolSize: get("schoolSize"),
        preferredDate: get("preferredDate") || undefined,
        preferredTime: get("preferredTime") || undefined,
        goals: get("goals"),
      });
      setSubmitted(true);
    } catch (err: any) {
      setError(
        err?.message ?? "Something went wrong submitting your request. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex h-screen flex-col lg:grid lg:grid-cols-2">
      {/* ── Left panel: image + copy ── */}
      <aside className="relative hidden flex-col justify-between p-12 xl:p-16 lg:flex">
        <Image
          src={AtlasWall}
          alt=""
          fill
          className="object-cover object-center"
          priority
        />
        <div className="absolute inset-0 bg-[#100C08]/55" />
        <div className="absolute inset-0 bg-linear-to-b from-[#100C08]/20 via-transparent to-[#100C08]/85" />

        {/* Logo */}
        <div
          className="relative z-10 flex items-center gap-3"
          style={{ fontSize: "clamp(20px, 5vw, 26px)" }}
        >
          <Image
            src={Logo}
            alt="Atlas Logo"
            width={36}
            height={36}
            className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-xl p-1.5 bg-white/90 shadow-[0_6px_20px_rgba(20,34,50,0.18)] ring-1 ring-white/70"
          />
          <span className="atlas-brand text-2xl text-white">Atlas</span>
        </div>

        {/* Copy */}
        <div className="relative z-10">
          <h1 className="atlas-font text-[clamp(28px,2.8vw,40px)] font-semibold leading-[1.1] tracking-[-0.03em] text-white">
            {copy.title}
          </h1>
          <p className="body-font mt-3 max-w-xs text-[15px] leading-[1.75] text-white/55">
            {copy.subtitle}
          </p>

          {/* Steps */}
          <div className="mt-8 flex flex-col gap-4">
            {steps.map(({ icon: Icon, text }, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/6 backdrop-blur-sm">
                  <Icon size={13} className="text-[#427AB5]" />
                </div>
                <p className="body-font text-[13px] leading-[1.6] text-white/50">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* ── Right panel: form ── */}
      <article className="flex flex-col justify-center overflow-y-auto bg-[#0C1523] px-8 py-10 sm:px-12 xl:px-16">
        {/* Mobile logo + back link */}
        <div className="mb-8 flex items-center justify-between lg:hidden">
          <span className="atlas-brand text-2xl text-white">Atlas</span>
          <Link
            href="/welcome"
            className="body-font text-sm font-medium text-[#3F5570] transition-colors hover:text-white"
          >
            Back to site
          </Link>
        </div>

        {submitted ? (
          <div className="flex flex-col items-center gap-5 py-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#22C55E]/20 bg-[#22C55E]/10">
              <CheckCircle2 size={26} className="text-[#22C55E]" />
            </div>
            <h2 className="atlas-font text-[26px] tracking-[-0.02em] text-white">
              We received your request.
            </h2>
            <p className="body-font max-w-sm text-[15px] leading-[1.75] text-[#6B7E96]">
              Our team will review your details and reach out soon to confirm
              your appointment.
            </p>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            className="grid grid-cols-1 gap-x-5 gap-y-3.5 sm:grid-cols-2"
          >
            <input type="hidden" name="intent" value={intent} />

            <label className={labelClass}>
              Full Name
              <input
                required
                name="fullName"
                className={inputClass}
                placeholder="Jane Doe"
              />
            </label>

            <label className={labelClass}>
              Work Email
              <input
                required
                type="email"
                name="workEmail"
                className={inputClass}
                placeholder="jane@school.edu"
              />
            </label>

            <label className={labelClass}>
              Phone Number
              <input
                required
                type="tel"
                name="phone"
                className={inputClass}
                placeholder="+1 (555) 123-4567"
              />
            </label>

            <label className={labelClass}>
              Organization Name
              <input
                required
                name="organization"
                className={inputClass}
                placeholder="Sunrise Academy"
              />
            </label>

            <label className={labelClass}>
              Your Role
              <select
                required
                name="role"
                defaultValue=""
                className={inputClass + " cursor-pointer"}
              >
                <option value="" disabled>
                  Select role
                </option>
                <option>School Owner</option>
                <option>Principal</option>
                <option>Administrator</option>
                <option>IT Lead</option>
                <option>Teacher</option>
              </select>
            </label>

            <label className={labelClass}>
              School Size
              <select
                required
                name="schoolSize"
                defaultValue=""
                className={inputClass + " cursor-pointer"}
              >
                <option value="" disabled>
                  Select size
                </option>
                <option>Under 200 learners</option>
                <option>200 – 500 learners</option>
                <option>500 – 1,000 learners</option>
                <option>1,000+ learners</option>
              </select>
            </label>

            <label className={labelClass}>
              Preferred Date
              <input
                required
                type="date"
                name="preferredDate"
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Preferred Time
              <input
                required
                type="time"
                name="preferredTime"
                className={inputClass}
              />
            </label>

            <label className={labelClass + " sm:col-span-2"}>
              What are you trying to improve?
              <textarea
                required
                name="goals"
                rows={2}
                className={inputClass + " resize-none"}
                placeholder="Tell us about your priorities — attendance, communication, reports, etc."
              />
            </label>

            <div className="sm:col-span-2">
              {error && (
                <p className="body-font mb-2.5 text-[12px] text-[#F87171]">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="body-font w-full rounded-lg bg-[#427AB5] py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#3A6DA0] active:bg-[#335F8C] disabled:opacity-60"
              >
                {submitting ? "Submitting…" : copy.button}
              </button>
              <p className="body-font mt-2.5 text-[11px] text-[#243650]">
                No commitment · We&apos;ll follow up within 1 business day
              </p>
            </div>
          </form>
        )}

        {/* Bottom links */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/welcome"
            className="body-font hidden text-[11px] text-[#2E4460] transition-colors hover:text-[#427AB5] lg:block"
          >
            Back to site
          </Link>
          <span className="hidden text-[#1A2A3A] lg:block">·</span>
          <Link
            href="/privacy-policy"
            className="body-font text-[11px] text-[#2E4460] transition-colors hover:text-[#427AB5]"
          >
            Privacy Policy
          </Link>
          <span className="text-[#1A2A3A]">·</span>
          <Link
            href="/terms-of-service"
            className="body-font text-[11px] text-[#2E4460] transition-colors hover:text-[#427AB5]"
          >
            Terms of Service
          </Link>
        </div>
      </article>
    </div>
  );
}
