"use client";

import React, { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  BarChart2,
  CheckCheck,
  ChevronDown,
  Download,
  FileText,
  Image as ImageIcon,
  Megaphone,
  Mic,
  Paperclip,
  Play,
  Send,
  Upload,
  Users,
} from "lucide-react";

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
    id: "attendance",
    label: "Attendance Alerts",
    heading: "Parents know the moment it happens.",
    desc: "The instant a student is marked absent or late, their parent is notified — no delays, no manual calls, no missed updates.",
    accentColor: "#FBBF24",
  },
  {
    id: "receipts",
    label: "Read Receipts",
    heading: "Know exactly who's seen it.",
    desc: "Real-time delivery and read confirmations for every message. Build confidence that your communications are reaching families.",
    accentColor: "#A78BFA",
  },
  {
    id: "voice",
    label: "Voice Notes",
    heading: "Send your voice, not just words.",
    desc: "Record and send audio updates to parents — perfect for nuanced feedback and warm check-ins that text can't quite capture.",
    accentColor: "#FB7185",
  },
  {
    id: "files",
    label: "File Sharing",
    heading: "Attach what matters.",
    desc: "Share report cards, permission slips, timetables, and documents right inside the conversation. No email required.",
    accentColor: "#2DD4BF",
  },
];

/* ── Shared widget shell ─────────────────────────────────── */

function WidgetShell({
  accent,
  children,
}: {
  accent: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative w-full max-w-96">
      {/* Colour glow behind the card */}
      <div className="pointer-events-none absolute -inset-12 rounded-[80px] transition-colors duration-700" />
      <div className="relative overflow-hidden rounded-2xl border border-white/8 bg-[#0C1523]">
        {children}
      </div>
    </div>
  );
}

/* Helper: horizontal divider row */
const divider = "border-b border-white/[0.07]";

/* ── Widget 1 — Announcements ────────────────────────────── */

function AnnouncementsWidget({ accent }: { accent: string }) {
  return (
    <WidgetShell accent={accent}>
      {/* Header */}
      <div
        className={`flex items-center justify-between px-5 py-3.5 ${divider}`}
      >
        <div className="flex items-center gap-2">
          <Megaphone size={14} style={{ color: accent }} />
          <span className="body-font text-[13px] font-medium text-white">
            New Announcement
          </span>
        </div>
        <button
          className="body-font flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold text-black"
          style={{ background: accent }}
        >
          <Send size={11} strokeWidth={2.5} />
          Send Now
        </button>
      </div>

      {/* Recipients */}
      <div className={`flex items-center gap-2.5 px-5 py-3 ${divider}`}>
        <span className="body-font text-[11px] text-[#3F5570]">To</span>
        <div className="flex items-center gap-1.5 rounded-lg bg-white/[0.06] px-2.5 py-1.5">
          <Users size={11} style={{ color: accent }} />
          <span className="body-font text-[12px] text-[#C8D8EA]">
            All Parents — S1 to S6
          </span>
          <ChevronDown size={11} className="text-[#3F5570]" />
        </div>
        <span className="body-font ml-auto text-[11px] text-[#3F5570]">
          342 recipients
        </span>
      </div>

      {/* Message body */}
      <div className={`px-5 py-4 ${divider}`}>
        <p className="body-font text-[13.5px] leading-[1.75] text-[#A8BCCF]">
          📢 Term 3 begins{" "}
          <span className="font-medium text-white">Monday, 9 Jan.</span> School
          gates open at <span className="font-medium text-white">7:30 AM.</span>{" "}
          Please ensure your child arrives on time.
        </p>
      </div>

      {/* Delivery channels */}
      <div className="flex items-center gap-5 px-5 py-3.5">
        {[
          { label: "Push notification", on: true },
          { label: "SMS fallback", on: true },
          { label: "Email digest", on: false },
        ].map(({ label, on }) => (
          <div key={label} className="flex items-center gap-1.5">
            <div
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: on ? accent : "#243040" }}
            />
            <span
              className="body-font text-[11px]"
              style={{ color: on ? "#7A9CB5" : "#2E4460" }}
            >
              {label}
            </span>
          </div>
        ))}
      </div>
    </WidgetShell>
  );
}

/* ── Widget 2 — Direct Messages ──────────────────────────── */

const DM_MSGS = [
  {
    text: "Hi! Amara's been struggling with fractions. I wanted to check in before her assessment.",
    sent: false,
    time: "10:15 AM",
  },
  {
    text: "Thank you — we'll practise at home this weekend.",
    sent: true,
    time: "10:22 AM",
  },
  {
    text: "Perfect! I'll send over some practice sheets 📎",
    sent: false,
    time: "10:24 AM",
  },
];

function DirectMessagesWidget({ accent }: { accent: string }) {
  return (
    <WidgetShell accent={accent}>
      {/* Header */}
      <div className={`flex items-center gap-3 px-5 py-3.5 ${divider}`}>
        <div
          className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-[12px] font-semibold"
          style={{
            background: accent + "28",
            border: `1.5px solid ${accent}45`,
            color: accent,
          }}
        >
          MN
        </div>
        <div>
          <p className="body-font text-[13px] font-medium text-white">
            Ms. Ngo
          </p>
          <p className="body-font text-[11px] text-[#3F5570]">
            Class 4B · Mathematics
          </p>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <motion.div
            className="h-2 w-2 rounded-full"
            style={{ background: accent }}
            animate={{ opacity: [1, 0.4, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <span className="body-font text-[11px]" style={{ color: accent }}>
            Online
          </span>
        </div>
      </div>

      {/* Messages */}
      <div className={`flex flex-col gap-2.5 px-5 py-4 ${divider}`}>
        {DM_MSGS.map((msg, i) => (
          <motion.div
            key={i}
            className={`flex ${msg.sent ? "justify-end" : "justify-start"}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <div>
              <div
                className="px-3.5 py-2"
                style={{
                  background: msg.sent ? accent + "22" : "#162030",
                  borderRadius: msg.sent
                    ? "14px 14px 3px 14px"
                    : "14px 14px 14px 3px",
                  border: msg.sent
                    ? `1px solid ${accent}38`
                    : "1px solid transparent",
                  maxWidth: 280,
                }}
              >
                <p
                  className="body-font text-[12.5px] leading-[1.55]"
                  style={{ color: msg.sent ? "#E0F0FF" : "#A8BCCF" }}
                >
                  {msg.text}
                </p>
              </div>
              <p
                className={`body-font mt-0.5 px-1 text-[10px] text-[#2E4460] ${msg.sent ? "text-right" : ""}`}
              >
                {msg.time}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Input bar */}
      <div className="flex items-center gap-2.5 px-4 py-3">
        <div className="flex flex-1 items-center gap-2 rounded-xl bg-white/[0.05] px-3.5 py-2">
          <span className="body-font flex-1 text-[12px] text-[#263850]">
            Type a message…
          </span>
          <Paperclip size={13} className="text-[#263850]" />
        </div>
        <button
          className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl"
          style={{ background: accent }}
        >
          <Send size={13} className="text-black" strokeWidth={2.5} />
        </button>
      </div>
    </WidgetShell>
  );
}

/* ── Widget 3 — Attendance Alert ─────────────────────────── */

function AttendanceWidget({ accent }: { accent: string }) {
  return (
    <WidgetShell accent={accent}>
      {/* Live banner */}
      <div
        className="flex items-center gap-2.5 px-5 py-3"
        style={{
          background: accent + "16",
          borderBottom: `1px solid ${accent}22`,
        }}
      >
        <AlertTriangle size={13} style={{ color: accent }} />
        <span
          className="body-font text-[12px] font-semibold"
          style={{ color: accent }}
        >
          Live Attendance Alert · 8:06 AM
        </span>
        <motion.div
          className="ml-auto h-2 w-2 rounded-full"
          style={{ background: accent }}
          animate={{ opacity: [1, 0.25, 1] }}
          transition={{ duration: 1.4, repeat: Infinity }}
        />
      </div>

      {/* Student row */}
      <div className={`flex items-center gap-3.5 px-5 py-4 ${divider}`}>
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[#162030] text-[14px] font-semibold text-[#7A9CB5]">
          KM
        </div>
        <div className="flex-1">
          <p className="body-font text-[14px] font-medium text-white">
            Kwame Mensah
          </p>
          <p className="body-font text-[11px] text-[#3F5570]">
            Class 3A · Roll no. 047
          </p>
        </div>
        <div
          className="rounded-lg px-2.5 py-1 text-[11px] font-semibold tracking-wide"
          style={{
            background: accent + "1E",
            color: accent,
            border: `1px solid ${accent}35`,
          }}
        >
          ABSENT
        </div>
      </div>

      {/* Detail row */}
      <div
        className={`flex items-center justify-between px-5 py-3.5 ${divider}`}
      >
        <div>
          <p className="body-font text-[11px] text-[#3F5570]">Period</p>
          <p className="body-font mt-0.5 text-[13px] text-white">
            Period 1 — Mathematics
          </p>
        </div>
        <div className="text-right">
          <p className="body-font text-[11px] text-[#3F5570]">Marked at</p>
          <p className="body-font mt-0.5 text-[13px] text-white">8:05 AM</p>
        </div>
      </div>

      {/* Parent notification + reply */}
      <div className="px-5 py-4">
        <div className="mb-2.5 flex items-center gap-2">
          <CheckCheck size={13} style={{ color: accent }} />
          <span className="body-font text-[12px] text-[#7A9CB5]">
            Parent notified instantly at 8:06 AM
          </span>
        </div>
        <div className="rounded-xl bg-[#162030] px-3.5 py-3">
          <p className="body-font text-[11px] text-[#3F5570]">
            Parent replied · 8:09 AM
          </p>
          <p className="body-font mt-1 text-[12.5px] text-[#A8BCCF]">
            "He has a dentist appointment — he'll be in by 10 AM."
          </p>
        </div>
      </div>
    </WidgetShell>
  );
}

/* ── Widget 4 — Read Receipts ────────────────────────────── */

const RECENT_READS = [
  { name: "Sarah Mensah", time: "9:03 AM", initials: "SM" },
  { name: "James Kofi", time: "9:07 AM", initials: "JK" },
  { name: "Priya Nair", time: "9:12 AM", initials: "PN" },
  { name: "Marcus Asante", time: "9:15 AM", initials: "MA" },
];

function ReceiptsWidget({ accent }: { accent: string }) {
  return (
    <WidgetShell accent={accent}>
      {/* Header */}
      <div className={`flex items-center gap-2.5 px-5 py-3.5 ${divider}`}>
        <BarChart2 size={14} style={{ color: accent }} />
        <div>
          <p className="body-font text-[13px] font-medium text-white">
            Delivery Report
          </p>
          <p className="body-font text-[11px] text-[#3F5570]">
            Parent-Teacher Conference Reminder
          </p>
        </div>
      </div>

      {/* Stats + bar */}
      <div className={`px-5 py-4 ${divider}`}>
        <div className="mb-4 flex items-end gap-8">
          {[
            { val: "312", label: "Sent", muted: true, isAccent: false },
            { val: "284", label: "Delivered", muted: false, isAccent: false },
            { val: "261", label: "Read", muted: false, isAccent: true },
          ].map(({ val, label, muted, isAccent }) => (
            <div key={label}>
              <p
                className="atlas-font text-[30px] leading-none tracking-tight"
                style={{
                  color: isAccent ? accent : muted ? "#2E4460" : "white",
                }}
              >
                {val}
              </p>
              <p className="body-font mt-1 text-[11px] text-[#3F5570]">
                {label}
              </p>
            </div>
          ))}
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-[#162030]">
          <motion.div
            className="h-full rounded-full"
            style={{ background: accent }}
            initial={{ width: 0 }}
            animate={{ width: "84%" }}
            transition={{ duration: 1.0, delay: 0.3 }}
          />
        </div>
        <p className="body-font mt-1.5 text-[11px] text-[#3F5570]">
          84% read rate
        </p>
      </div>

      {/* Recent reads list */}
      <div className="px-5 py-3.5">
        <p className="body-font mb-3 text-[11px] text-[#3F5570]">
          Recent reads
        </p>
        <div className="flex flex-col gap-2.5">
          {RECENT_READS.map((r, i) => (
            <motion.div
              key={r.name}
              className="flex items-center gap-2.5"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.09 + 0.3 }}
            >
              <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[#162030] text-[9px] font-semibold text-[#6A8299]">
                {r.initials}
              </div>
              <p className="body-font flex-1 text-[12px] text-[#A8BCCF]">
                {r.name}
              </p>
              <div className="flex items-center gap-1">
                <CheckCheck size={11} style={{ color: accent }} />
                <span className="body-font text-[10px] text-[#3F5570]">
                  {r.time}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </WidgetShell>
  );
}

/* ── Widget 5 — Voice Notes ──────────────────────────────── */

const WAVE_BARS = [
  4, 8, 6, 12, 9, 5, 14, 8, 11, 5, 9, 7, 4, 11, 6, 14, 8, 5, 12, 7, 4, 10, 6,
  13, 8, 5, 15, 9, 6, 4,
];
const PLAYHEAD = 10; // first N bars are "played"

function VoiceWidget({ accent }: { accent: string }) {
  return (
    <WidgetShell accent={accent}>
      {/* Header */}
      <div className={`flex items-center gap-3 px-5 py-3.5 ${divider}`}>
        <div
          className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full"
          style={{
            background: accent + "22",
            border: `1.5px solid ${accent}40`,
          }}
        >
          <Mic size={13} style={{ color: accent }} />
        </div>
        <div>
          <p className="body-font text-[13px] font-medium text-white">
            Voice Note
          </p>
          <p className="body-font text-[11px] text-[#3F5570]">
            Mr. Asante · Class 4B · 2:15 PM
          </p>
        </div>
      </div>

      {/* Player */}
      <div className={`px-5 py-5 ${divider}`}>
        <div className="flex items-center gap-3">
          <button
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full"
            style={{ background: accent }}
          >
            <Play size={14} fill="black" className="ml-0.5 text-black" />
          </button>

          {/* Waveform */}
          <div
            className="flex flex-1 items-center gap-[2.5px]"
            style={{ height: 36 }}
          >
            {WAVE_BARS.map((h, i) => (
              <div
                key={i}
                className="rounded-full transition-colors duration-500"
                style={{
                  width: 3,
                  height: h,
                  background: i < PLAYHEAD ? accent : "#1E2B3B",
                }}
              />
            ))}
          </div>

          <span className="body-font flex-shrink-0 text-[12px] text-[#3F5570]">
            0:24
          </span>
        </div>

        {/* Scrubber */}
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-[#162030]">
          <div
            className="h-full rounded-full"
            style={{ width: "34%", background: accent }}
          />
        </div>
        <div className="mt-1 flex justify-between">
          <span className="body-font text-[10px] text-[#3F5570]">0:08</span>
          <span className="body-font text-[10px] text-[#3F5570]">0:24</span>
        </div>
      </div>

      {/* Transcript */}
      <div className="px-5 py-4">
        <p className="body-font mb-2 text-[11px] text-[#3F5570]">
          Transcript preview
        </p>
        <p className="body-font text-[13px] leading-[1.75] text-[#A8BCCF]">
          "Amara has shown real improvement this week. Her fractions work was{" "}
          <span className="text-white">particularly strong</span> — I think the
          extra practice at home is working beautifully…"
        </p>
      </div>
    </WidgetShell>
  );
}

/* ── Widget 6 — File Sharing ─────────────────────────────── */

type FileRow = {
  name: string;
  size: string;
  Icon: React.ElementType;
  done: boolean;
};

const FILES: FileRow[] = [
  { name: "Report_Card_T2.pdf", size: "1.2 MB", Icon: FileText, done: true },
  { name: "Permission_Slip.pdf", size: "0.3 MB", Icon: FileText, done: true },
  {
    name: "Class_Photo_2024.jpg",
    size: "2.1 MB",
    Icon: ImageIcon,
    done: false,
  },
];

function FilesWidget({ accent }: { accent: string }) {
  return (
    <WidgetShell accent={accent}>
      {/* Header */}
      <div
        className={`flex items-center justify-between px-5 py-3.5 ${divider}`}
      >
        <div className="flex items-center gap-2">
          <Paperclip size={14} style={{ color: accent }} />
          <span className="body-font text-[13px] font-medium text-white">
            Shared Files
          </span>
          <span className="body-font rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] text-[#6A8299]">
            Amara Owusu · 4B
          </span>
        </div>
        <button
          className="body-font flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium"
          style={{
            color: accent,
            borderColor: accent + "38",
            background: accent + "10",
          }}
        >
          <Upload size={11} />
          Upload
        </button>
      </div>

      {/* File list */}
      <div className="px-3 py-2">
        {FILES.map(({ name, size, Icon, done }, i) => (
          <motion.div
            key={name}
            className="flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-white/[0.04]"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <div
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg"
              style={{
                background: done ? accent + "1E" : "#162030",
                border: done
                  ? `1px solid ${accent}30`
                  : "1px solid transparent",
              }}
            >
              <Icon size={15} style={{ color: done ? accent : "#3F5570" }} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="body-font truncate text-[13px] text-white">
                {name}
              </p>
              <p className="body-font text-[11px] text-[#3F5570]">{size}</p>
            </div>
            {done ? (
              <Download size={14} className="flex-shrink-0 text-[#3F5570]" />
            ) : (
              <div className="h-4 w-4 flex-shrink-0 animate-spin rounded-full border-2 border-[#3F5570] border-t-transparent" />
            )}
          </motion.div>
        ))}
      </div>

      {/* Footer */}
      <div
        className={`flex items-center justify-between px-5 py-3 border-t border-white/[0.07]`}
      >
        <p className="body-font text-[11px] text-[#3F5570]">
          3 files · 3.6 MB total
        </p>
        <p className="body-font text-[11px]" style={{ color: accent }}>
          All synced ✓
        </p>
      </div>
    </WidgetShell>
  );
}

/* ── Widget dispatcher ───────────────────────────────────── */

function StepWidget({ stepId, accent }: { stepId: string; accent: string }) {
  switch (stepId) {
    case "announcements":
      return <AnnouncementsWidget accent={accent} />;
    case "direct":
      return <DirectMessagesWidget accent={accent} />;
    case "attendance":
      return <AttendanceWidget accent={accent} />;
    case "receipts":
      return <ReceiptsWidget accent={accent} />;
    case "voice":
      return <VoiceWidget accent={accent} />;
    case "files":
      return <FilesWidget accent={accent} />;
    default:
      return null;
  }
}

/* ── Main component ──────────────────────────────────────── */

export default function HowItWorks() {
  const [activeStep, setActiveStep] = useState(0);
  const touchStartYRef = useRef<number | null>(null);
  const stepCount = steps.length;
  const NAV_HEIGHT = 64; // keeps section below fixed navbar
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
              <StepWidget stepId={step.id} accent={step.accentColor} />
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
