"use client";

import React, { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import IPhoneFrame from "./IPhoneFrame";

/* ── Step definitions ────────────────────────────────────── */

interface Step {
  id: string;
  label: string;
  heading: string;
  desc: string;
  accentColor: string;
}

const steps: Step[] = [
  {
    id: "announcements",
    label: "Announcements",
    heading: "Broadcast to every family.",
    desc: "Send school-wide announcements instantly. Schedule ahead or send immediately — Atlas handles delivery to every parent, every time.",
    accentColor: "#22C55E",
  },
  {
    id: "direct",
    label: "Direct Messages",
    heading: "One-on-one with families.",
    desc: "Thread private conversations between teachers and parents. Every exchange stays organized, searchable, and in one place.",
    accentColor: "#38BDF8",
  },
  {
    id: "schedule",
    label: "Schedule",
    heading: "Every exam and assignment, in view.",
    desc: "Parents and students see the full academic calendar — exams, assignments, and quizzes — updated the moment a teacher schedules one.",
    accentColor: "#FBBF24",
  },
  {
    id: "financials",
    label: "Financials",
    heading: "Fees, without the paper chase.",
    desc: "Parents view invoices, track balances, and submit payments right from Atlas — no more lost receipts or trips to the bursar's office.",
    accentColor: "#A78BFA",
  },
  ];

/* ── Step image mapping ─────────────────────────────── */

const STEP_IMAGES: Record<string, string> = {
  announcements: "/assets/announcements.jpeg",
  direct: "/assets/messaging.jpeg",
  schedule: "/assets/schedule.jpeg",
  financials: "/assets/financials.jpeg",
};

export default function HowItWorks() {
  const [activeStep, setActiveStep] = useState(0);
  const touchStartYRef = useRef<number | null>(null);
  const stepCount = steps.length;
  const lockRef = useRef(false);
  const SWIPE_THRESHOLD = 24;
  const STEP_TRANSITION_MS = 420;

  const jumpToStep = (idx: number) => {
    const next = Math.max(0, Math.min(stepCount - 1, idx));
    setActiveStep(next);
  };

  const moveStepBy = (delta: number) => {
    if (lockRef.current) return;
    const next = Math.max(0, Math.min(stepCount - 1, activeStep + delta));
    if (next === activeStep) return;
    lockRef.current = true;
    setActiveStep(next);
    window.setTimeout(() => {
      lockRef.current = false;
    }, STEP_TRANSITION_MS);
  };

  const step = steps[activeStep];

  return (
    <section
      id="how-it-works"
      className="relative bg-[#100C08]"
      style={{
        height: "clamp(820px, 94vh, 920px)",
      }}
    >
      <div
        className="mx-auto flex h-full w-full max-w-6xl flex-col items-center justify-between gap-5 px-6 py-8 sm:px-10 sm:py-10"
        onWheel={(event) => {
          event.preventDefault();
          if (Math.abs(event.deltaY) < 8) return;
          moveStepBy(event.deltaY > 0 ? 1 : -1);
        }}
        onTouchStart={(event) => {
          touchStartYRef.current = event.touches[0]?.clientY ?? null;
        }}
        onTouchEnd={(event) => {
          const startY = touchStartYRef.current;
          const endY = event.changedTouches[0]?.clientY ?? null;
          touchStartYRef.current = null;
          if (startY == null || endY == null) return;
          const deltaY = startY - endY;
          if (Math.abs(deltaY) < SWIPE_THRESHOLD) return;
          moveStepBy(deltaY > 0 ? 1 : -1);
        }}
      >
        {/* ── Heading ── */}
        <div className="text-center">
          <p className="body-font mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2A3F58]">
            How it works
          </p>
          <h2 className="atlas-font text-[clamp(22px,3.2vw,42px)] leading-[1.1] tracking-[-0.03em] text-white">
            Equip your school with
            <br className="hidden sm:block" /> conversational messaging.
          </h2>
        </div>

        {/* ── Widget area + side dots ── */}
        <div className="relative flex w-full flex-1 items-center justify-center overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={step.id}
              className="flex w-full justify-center px-4 sm:px-8"
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.97 }}
              transition={{ duration: 0.36, ease: "easeOut" }}
            >
               <div className="w-full max-w-[200px]">
                  <IPhoneFrame
                    src={STEP_IMAGES[step.id] || "/assets/messaging.jpeg"}
                    alt={`Atlas ${step.label} feature`}
                    priority
                  />
                </div>
            </motion.div>
          </AnimatePresence>

          {/* Vertical progress dots */}
          <div className="absolute right-0 top-1/2 flex -translate-y-1/2 flex-col gap-1.5 pr-1 sm:pr-6">
            {steps.map((s, i) => (
              <motion.button
                key={s.id}
                onClick={() => jumpToStep(i)}
                className="rounded-full"
                animate={{
                  width: i === activeStep ? 18 : 5,
                  background: i === activeStep ? step.accentColor : "#1A2535",
                }}
                style={{ height: 5 }}
                aria-label={s.label}
              />
            ))}
          </div>
        </div>

        {/* ── Tabs + description ── */}
        <div className="w-full max-w-3xl">
          {/* Tab pills */}
          <div className="overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex min-w-max items-center justify-start gap-1 px-1 sm:min-w-0 sm:justify-center sm:gap-2 sm:px-0">
            {steps.map((s, i) => (
              <button
                key={s.id}
                onClick={() => jumpToStep(i)}
                className="body-font shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-all duration-200 sm:px-3.5 sm:text-[13px]"
                style={
                  i === activeStep
                    ? { background: "#16212F", color: "#EDF2F7" }
                    : { color: "#2E4460" }
                }
              >
                {s.label}
              </button>
            ))}
            </div>
          </div>

          {/* Heading + desc */}
          <AnimatePresence mode="wait">
            <motion.div
              key={step.id + "-desc"}
              initial={{ opacity: 0, y: 7 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -7 }}
              transition={{ duration: 0.26 }}
              className="mt-4 text-center"
            >
              <p className="atlas-font text-[16px] tracking-[-0.015em] text-white sm:text-[18px]">
                {step.heading}
              </p>
              <p className="body-font mx-auto mt-1.5 max-w-md text-[13px] leading-[1.7] text-[#3F5570]">
                {step.desc}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
