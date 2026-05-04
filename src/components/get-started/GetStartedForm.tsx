"use client";

import { FormEvent, useMemo, useState } from "react";

type Intent = "get-started" | "request-demo" | "enroll-now";

const intentContent: Record<
  Intent,
  {
    badge: string;
    title: string;
    subtitle: string;
    button: string;
  }
> = {
  "get-started": {
    badge: "Get Started",
    title: "Let’s learn about your school",
    subtitle:
      "Share your context and we’ll help you get started with the right Atlas setup.",
    button: "Submit Inquiry",
  },
  "request-demo": {
    badge: "Request Demo",
    title: "Book a tailored Atlas demo",
    subtitle:
      "Tell us what you need and we’ll schedule a walkthrough focused on your goals.",
    button: "Request Demo",
  },
  "enroll-now": {
    badge: "Enroll Now",
    title: "Start your onboarding process",
    subtitle:
      "Complete this form so our team can guide your enrollment and launch timeline.",
    button: "Start Enrollment",
  },
};

function normalizeIntent(value: string | null | undefined): Intent {
  if (value === "request-demo") return "request-demo";
  if (value === "enroll-now") return "enroll-now";
  return "get-started";
}

export default function GetStartedForm({
  initialIntent,
}: {
  initialIntent?: string;
}) {
  const intent = normalizeIntent(initialIntent);
  const copy = useMemo(() => intentContent[intent], [intent]);
  const [submitted, setSubmitted] = useState(false);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
  };

  return (
    <section className="relative overflow-hidden bg-[#F8FAFD] px-4 py-24 sm:px-6 md:px-8 lg:px-12">
      <div className="absolute -top-16 -right-12 h-72 w-72 rounded-full bg-[#427AB5]/12 blur-3xl" />
      <div className="absolute -bottom-20 left-0 h-72 w-72 rounded-full bg-[#F7DD7D]/20 blur-3xl" />

      <div className="relative mx-auto w-full max-w-6xl overflow-hidden rounded-3xl border border-[#D8E5F3] shadow-[0_20px_60px_rgba(26,16,32,0.12)]">
        <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
          <aside
            className="relative overflow-hidden p-7 sm:p-8 text-white md:p-10"
            style={{
              background: "linear-gradient(135deg, #1A1020 0%, #1A2D4A 100%)",
            }}
          >
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#427AB5]/35" />
            <div className="absolute left-18 -bottom-18.5 h-44 w-44 rounded-full bg-[#F7DD7D]/16" />
            <div className="absolute right-14 bottom-12 h-12 w-12 rounded-full bg-white/12" />

            <p className="relative z-10 body-font inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#F7DD7D]">
              {copy.badge}
            </p>
            <h1 className="relative z-10 atlas-font mt-5 text-3xl sm:text-4xl font-black leading-tight tracking-tight">
              {copy.title}
            </h1>
            <p className="relative z-10 body-font mt-4 text-[15px] leading-7 text-white/70">
              {copy.subtitle}
            </p>

            <div className="relative z-10 mt-8 space-y-4 body-font text-sm text-white/85">
              <p>1. We review your requirements within 1 business day.</p>
              <p>2. We schedule a discovery call with your team.</p>
              <p>3. We map rollout steps and onboarding timeline.</p>
            </div>
          </aside>

          <article className="bg-white p-6 sm:p-8 md:p-10">
            {submitted ? (
              <div className="rounded-2xl border border-[#D5E6F8] bg-white p-6">
                <h2 className="atlas-font text-2xl font-black text-[#1A1020]">
                  Thanks, we received your request.
                </h2>
                <p className="body-font mt-3 text-[#4A596D] leading-7">
                  Our team will review your details and reach out soon to
                  confirm your appointment.
                </p>
              </div>
            ) : (
              <form
                onSubmit={onSubmit}
                className="grid grid-cols-1 gap-5 sm:grid-cols-2"
              >
                <input type="hidden" name="intent" value={intent} />

                <label className="body-font text-sm text-[#3A3240]">
                  Full Name
                  <input
                    required
                    name="fullName"
                    className="mt-2 w-full rounded-xl border border-[#D9E2EE] px-4 py-3 text-sm outline-none transition focus:border-[#427AB5]"
                    placeholder="Jane Doe"
                  />
                </label>

                <label className="body-font text-sm text-[#3A3240]">
                  Work Email
                  <input
                    required
                    type="email"
                    name="workEmail"
                    className="mt-2 w-full rounded-xl border border-[#D9E2EE] px-4 py-3 text-sm outline-none transition focus:border-[#427AB5]"
                    placeholder="jane@school.edu"
                  />
                </label>

                <label className="body-font text-sm text-[#3A3240]">
                  Phone Number
                  <input
                    required
                    type="tel"
                    name="phone"
                    className="mt-2 w-full rounded-xl border border-[#D9E2EE] px-4 py-3 text-sm outline-none transition focus:border-[#427AB5]"
                    placeholder="+1 (555) 123-4567"
                  />
                </label>

                <label className="body-font text-sm text-[#3A3240]">
                  Organization Name
                  <input
                    required
                    name="organization"
                    className="mt-2 w-full rounded-xl border border-[#D9E2EE] px-4 py-3 text-sm outline-none transition focus:border-[#427AB5]"
                    placeholder="Sunrise Academy"
                  />
                </label>

                <label className="body-font text-sm text-[#3A3240]">
                  Your Role
                  <select
                    required
                    name="role"
                    className="mt-2 w-full rounded-xl border border-[#D9E2EE] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#427AB5]"
                    defaultValue=""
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

                <label className="body-font text-sm text-[#3A3240]">
                  School Size
                  <select
                    required
                    name="schoolSize"
                    className="mt-2 w-full rounded-xl border border-[#D9E2EE] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#427AB5]"
                    defaultValue=""
                  >
                    <option value="" disabled>
                      Select size
                    </option>
                    <option>Under 200 learners</option>
                    <option>200 - 500 learners</option>
                    <option>500 - 1,000 learners</option>
                    <option>1,000+ learners</option>
                  </select>
                </label>

                <label className="body-font text-sm text-[#3A3240]">
                  Preferred Date
                  <input
                    required
                    type="date"
                    name="preferredDate"
                    className="mt-2 w-full rounded-xl border border-[#D9E2EE] px-4 py-3 text-sm outline-none transition focus:border-[#427AB5]"
                  />
                </label>

                <label className="body-font text-sm text-[#3A3240]">
                  Preferred Time
                  <input
                    required
                    type="time"
                    name="preferredTime"
                    className="mt-2 w-full rounded-xl border border-[#D9E2EE] px-4 py-3 text-sm outline-none transition focus:border-[#427AB5]"
                  />
                </label>

                <label className="body-font text-sm text-[#3A3240] sm:col-span-2">
                  What are you trying to improve?
                  <textarea
                    required
                    name="goals"
                    rows={4}
                    className="mt-2 w-full resize-y rounded-xl border border-[#D9E2EE] px-4 py-3 text-sm outline-none transition focus:border-[#427AB5]"
                    placeholder="Tell us about your priorities (enrollment, attendance, communication, reports, billing, etc.)"
                  />
                </label>

                <button
                  type="submit"
                  className="btn-primary btn-primary-md sm:col-span-2 justify-self-start"
                >
                  <span>{copy.button}</span>
                </button>
              </form>
            )}
          </article>
        </div>
      </div>
    </section>
  );
}
