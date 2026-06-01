"use client";

import { Bell, CheckCheck, MessageCircle, Shield, Zap } from "lucide-react";

/* ── Inline conversation visual (dark-themed) ────────────── */

function AboutVisual() {
  return (
    <div className="relative flex w-full flex-col items-center gap-4 py-6">
      {/* Floating alert chip — top left */}
      <div className="self-start ml-4 sm:ml-10 flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#0C1523] px-4 py-3 shadow-lg">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#22C55E]/15">
          <Bell size={13} className="text-[#22C55E]" />
        </div>
        <div>
          <p className="body-font text-[12px] font-semibold text-white">
            Attendance confirmed
          </p>
          <p className="body-font text-[11px] text-[#3F5570]">
            Amara is present today · 8:02 AM
          </p>
        </div>
        <div className="ml-1 h-2 w-2 shrink-0 rounded-full bg-[#22C55E]" />
      </div>

      {/* Main conversation card */}
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-white/8 bg-[#0C1523] shadow-[0_24px_64px_rgba(0,0,0,0.5)]">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-3.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#38BDF8]/15 text-[12px] font-semibold text-[#38BDF8]">
            MN
          </div>
          <div>
            <p className="body-font text-[13px] font-semibold text-white">
              Ms. Ngo
            </p>
            <p className="body-font text-[11px] text-[#3F5570]">
              Class 4B · Mathematics
            </p>
          </div>
          <span className="body-font ml-auto text-[11px] font-medium text-[#22C55E]">
            ● Online
          </span>
        </div>

        {/* Messages */}
        <div className="flex flex-col gap-2.5 px-5 py-4">
          <div className="max-w-[82%] rounded-2xl rounded-tl-sm bg-[#162030] px-3.5 py-2.5">
            <p className="body-font text-[12.5px] leading-[1.6] text-[#A8BCCF]">
              Amara did brilliantly on her assessment! Her fractions work was
              outstanding 🎉
            </p>
          </div>
          <div className="ml-auto max-w-[78%] rounded-2xl rounded-tr-sm bg-[#2563EB] px-3.5 py-2.5">
            <p className="body-font text-[12.5px] leading-[1.6] text-white">
              That's wonderful — we've been practising every evening!
            </p>
          </div>
          <div className="flex items-center justify-end gap-1.5">
            <CheckCheck size={12} className="text-[#3B82F6]" />
            <span className="body-font text-[10px] text-[#3F5570]">
              Read · 4:47 PM
            </span>
          </div>
        </div>
      </div>

      {/* Floating read-rate chip — bottom right */}
      <div className="self-end mr-4 sm:mr-10 flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#0C1523] px-4 py-3 shadow-lg">
        <MessageCircle size={14} className="shrink-0 text-[#427AB5]" />
        <div>
          <p className="body-font text-[12px] font-semibold text-white">
            98% read rate
          </p>
          <p className="body-font text-[11px] text-[#3F5570]">
            Avg. across all schools
          </p>
        </div>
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
  { icon: Shield, label: "SMS fallback" },
  { icon: Bell, label: "Attendance alerts" },
  { icon: MessageCircle, label: "Voice notes" },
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
