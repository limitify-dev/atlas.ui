"use client";

import { useState } from "react";
import { ArrowUpRight, CheckCheck } from "lucide-react";

/* ── Data ────────────────────────────────────────────────── */

const eventLog = [
  { label: "message.sent", color: "text-[#7DD3FC]" },
  { label: '  thread_id   "parent_8473"', color: "text-[#94A3B8]" },
  { label: '  type        "announcement"', color: "text-[#94A3B8]" },
  { label: "", color: "" },
  { label: "attendance.alert", color: "text-[#86EFAC]" },
  { label: '  student     "Amara K."', color: "text-[#94A3B8]" },
  { label: '  status      "present"', color: "text-[#94A3B8]" },
  { label: "", color: "" },
  { label: "notification.push", color: "text-[#FCA5A5]" },
  { label: "  read        true", color: "text-[#94A3B8]" },
  { label: '  delivered   "08:12 AM"', color: "text-[#94A3B8]" },
  { label: "", color: "" },
  { label: "parent.reply", color: "text-[#C4B5FD]" },
  { label: '  sentiment   "positive"', color: "text-[#94A3B8]" },
  { label: '  at          "08:15 AM"', color: "text-[#94A3B8]" },
];

const stats = [
  { value: "99.95%", label: "Uptime" },
  { value: "<5s", label: "Latency" },
  { value: "SMS", label: "Fall back" },
];

const plans = [
  {
    key: "school",
    label: "School",
    tagline: "For single campuses.",
    desc: "Up to 2,000 students. Full messaging suite, parent portal, and real-time attendance alerts — all included.",
  },
  {
    key: "district",
    label: "District",
    tagline: "For multi-campus networks.",
    desc: "Unlimited schools. Centralized dashboards, district-wide broadcasts, and advanced analytics at scale.",
  },
];

/* ── Component ───────────────────────────────────────────── */

export default function Solutions() {
  const [activePlan, setActivePlan] = useState("school");
  const plan = plans.find((p) => p.key === activePlan)!;

  return (
    <section
      id="solutions"
      className="bg-[#100C08] px-4 py-16 sm:px-6 sm:py-20 md:px-8 xl:px-15"
    >
      <div className="mx-auto max-w-7xl">

        {/* ── Heading ── */}
        <div className="mb-10 sm:mb-12">
          <h2 className="atlas-font text-[clamp(30px,4vw,54px)] leading-[1.06] tracking-[-0.03em] text-white">
            Modern school communication is here.
          </h2>
          <p className="body-font mt-4 max-w-lg text-[15px] leading-[1.7] text-[#6B7E96]">
            Atlas connects parents and schools through real-time messaging,
            instant alerts, and smart delivery — all from one platform.
          </p>
        </div>

        {/* ── Uneven table-like layout ── */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">

          {/* Main feature card */}
          <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0B1220] lg:col-span-7">
            <div className="flex flex-col lg:grid lg:grid-cols-2 lg:h-full">

              {/* Text area */}
              <div className="flex flex-col justify-between p-7 sm:p-8">
                <div>
                  <p className="body-font text-[11px] font-semibold uppercase tracking-[0.13em] text-[#3D5370]">
                    Core Messaging
                  </p>
                  <h3 className="atlas-font mt-3 text-[22px] leading-tight tracking-tight text-white sm:text-[26px]">
                    Talk Like Family
                  </h3>
                  <p className="body-font mt-3 text-[14px] leading-[1.7] text-[#9EB2C9]">
                    Enable emoji reactions, voice notes, rich media, and direct
                    teacher–parent threads. Support for push notifications
                    and SMS is included.
                  </p>
                </div>
                <a
                  href="#"
                  className="body-font mt-7 inline-flex w-fit items-center gap-1 border-b border-[#5B7EA5]/50 pb-0.5 text-[13px] font-medium text-[#BED5EE] transition-opacity hover:opacity-75"
                >
                  Explore messaging
                  <ArrowUpRight size={13} strokeWidth={2.2} />
                </a>
              </div>

              {/* Chat UI */}
              <div className="flex min-h-55 flex-col justify-end gap-3 bg-[#0B1220] p-5 lg:min-h-0">
                {/* Typing indicator */}
                <div className="flex items-end gap-2">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1E3250] text-[10px] font-semibold text-[#7BB4F0]">
                    P
                  </div>
                  <div className="rounded-2xl rounded-bl-sm bg-[#172336] px-3.5 py-2.5">
                    <p className="body-font text-[12.5px] leading-normal text-[#C8D8EA]">
                      Hi Ms. Ngo, has Amara's report card been released yet?
                    </p>
                  </div>
                </div>

                {/* Teacher reply */}
                <div className="flex items-end justify-end gap-2">
                  <div className="max-w-[78%] rounded-2xl rounded-br-sm bg-[#2563EB] px-3.5 py-2.5">
                    <p className="body-font text-[12.5px] leading-normal text-white">
                      Yes! It's on Atlas now — she did brilliantly this term 🎉
                    </p>
                  </div>
                </div>

                {/* Status */}
                <div className="flex items-center justify-end gap-1.5">
                  <CheckCheck size={12} className="text-[#3B82F6]" />
                  <span className="body-font text-[10px] text-[#3B5470]">
                    Read · 10:42 AM
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Event log panel */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#0B1220] p-6 sm:p-7 lg:col-span-5">
            <p className="body-font mb-5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#2E4460]">
              Live message events
            </p>
            <div>
              {eventLog.map((line, i) =>
                line.label === "" ? (
                  <div key={i} className="h-3" />
                ) : (
                  <p
                    key={i}
                    className={`font-mono text-[11.5px] leading-[1.65] ${line.color}`}
                  >
                    {line.label}
                  </p>
                )
              )}
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
          {/* Stats card */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#0B1220] p-7 sm:p-8 lg:col-span-4">
            <p className="body-font text-[11px] font-semibold uppercase tracking-[0.13em] text-[#3D5370]">
              Infrastructure
            </p>
            <h3 className="atlas-font mt-3 text-[22px] leading-tight tracking-tight text-white sm:text-[26px]">
              Reliable Delivery at Scale
            </h3>
            <p className="body-font mt-2 text-[14px] leading-[1.7] text-[#9EB2C9]">
              Build mission-critical school workflows with the confidence of
              low latency, high throughput, and SMS fallback.
            </p>

            <div className="mt-6 grid grid-cols-3 gap-4 border-t border-white/[0.08] pt-6">
              {stats.map(({ value, label }) => (
                <div key={label}>
                  <p className="atlas-font text-[28px] leading-none tracking-[-0.03em] text-white sm:text-[34px]">
                    {value}
                  </p>
                  <p className="body-font mt-1.5 text-[12px] text-[#6D84A1]">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Plan toggle card */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#0B1220] p-7 sm:p-8 lg:col-span-8">
            <p className="body-font text-[11px] font-semibold uppercase tracking-[0.13em] text-[#3D5370]">
              Pricing
            </p>
            <h3 className="atlas-font mt-3 text-[22px] leading-tight tracking-tight text-white sm:text-[26px]">
              Pricing That Makes Sense
            </h3>
            <p className="body-font mt-2 text-[14px] leading-[1.7] text-[#9EB2C9]">
              Stop paying per-message. Atlas gives you unlimited parent
              communication for a flat, predictable rate.
            </p>

            <div className="mt-6">
              {/* Toggle */}
              <div className="inline-flex rounded-xl border border-white/[0.1] bg-white/[0.04] p-1">
                {plans.map((p) => (
                  <button
                    key={p.key}
                    onClick={() => setActivePlan(p.key)}
                    className={`body-font cursor-pointer rounded-lg px-5 py-1.5 text-[13px] font-medium transition-all duration-150 ${
                      activePlan === p.key
                        ? "bg-[#1F3450] text-white shadow-sm"
                        : "text-[#89A0BA] hover:text-white"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Plan description */}
              <div className="mt-4">
                <p className="atlas-font text-[15px] font-medium tracking-[-0.01em] text-white">
                  {plan.tagline}
                </p>
                <p className="body-font mt-1 text-[13px] leading-[1.6] text-[#8FA6C0]">
                  {plan.desc}
                </p>
              </div>
            </div>

            <a
              href="#"
              className="body-font mt-6 inline-flex w-fit items-center gap-1 border-b border-[#5B7EA5]/50 pb-0.5 text-[13px] font-medium text-[#BED5EE] transition-opacity hover:opacity-75"
            >
              View pricing
              <ArrowUpRight size={13} strokeWidth={2.2} />
            </a>
          </div>
        </div>

      </div>
    </section>
  );
}
