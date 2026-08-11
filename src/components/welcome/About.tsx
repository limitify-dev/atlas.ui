"use client";

import { Bell, CheckCheck, Paperclip, Users, Zap } from "lucide-react";
import IPhoneFrame from "./IPhoneFrame";

/* ── Inline visual (dark-themed) ──────────────────────────── */

function AboutVisual() {
  return (
    <div className="relative flex w-full flex-col items-center py-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(37,99,235,0.16),transparent_65%)]" />

      <div className="relative z-10 w-[62%] max-w-72 drop-shadow-2xl">
        <IPhoneFrame
          src="/assets/home.jpeg"
          alt="Atlas parent home dashboard with children, messages, finances, and events"
        />
      </div>

      {/* Subtle dot grid */}
      <div className="pointer-events-none absolute -bottom-2 -left-4 grid grid-cols-5 gap-2 opacity-10">
        {Array.from({ length: 20 }).map((_, i) => (
          <span key={i} className="h-1.5 w-1.5 rounded-full bg-[#427AB5]" />
        ))}
      </div>
    </div>
  );
}

/* ── Benefit pills ───────────────────────────────────────── */

const BENEFITS = [
  { icon: Zap, label: "Instant delivery" },
  { icon: CheckCheck, label: "Read receipts" },
  { icon: Paperclip, label: "File sharing" },
  { icon: Bell, label: "Attendance alerts" },
  { icon: Users, label: "Class groups" },
];

/* ── Section ─────────────────────────────────────────────── */

export default function About() {
  return (
    <section
      id="about"
      className="relative overflow-hidden bg-[#100C08] px-6 py-20 md:px-10 lg:px-16"
    >
      {/* Subtle background glows */}
      <div className="pointer-events-none absolute left-0 top-0 h-96 w-96 rounded-full bg-[#427AB5]/5 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-[#22C55E]/4 blur-3xl" />

      <div className="relative mx-auto max-w-7xl">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          {/* ── Left: visual ── */}
          <AboutVisual />

          {/* ── Right: copy ── */}
          <div className="max-w-xl">
            <span className="body-font inline-block text-[12px] font-semibold uppercase tracking-[0.18em] text-[#427AB5]">
              About Atlas
            </span>

            <h2 className="atlas-font mt-4 text-[clamp(30px,3.5vw,50px)] leading-[1.06] tracking-[-0.03em] text-white">
              The direct line between{" "}
              <span className="text-[#427AB5]">school and home.</span>
            </h2>

            <p className="body-font mt-6 text-[16px] leading-[1.8] text-[#e2e3e3]">
              School communication is broken. Parents miss calls, emails go
              unread, and teachers spend precious time chasing updates. Atlas
              fixes that — permanently.
            </p>

            <p className="body-font mt-4 text-[16px] leading-[1.8] text-[#e2e3e3]">
              We built a real-time messaging platform designed specifically for
              the parent–school relationship. Every alert, every conversation,
              every update — delivered instantly to the families who need it
              most, through channels they actually use.
            </p>

            <p className="body-font mt-4 text-[16px] leading-[1.8] text-[#e2e3e3]">
              When parents are informed and teachers are heard, students thrive.
              That's not a tagline — it's what happens when a school
              communicates clearly.
            </p>

            {/* Benefit pills */}
            <div className="mt-8 flex flex-wrap gap-2.5">
              {BENEFITS.map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-2 rounded-full border border-white/8 bg-white/4 px-3.5 py-1.5"
                >
                  <Icon size={12} className="shrink-0 text-[#427AB5]" />
                  <span className="body-font text-[13px] font-medium text-[#e2e3e3]">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
