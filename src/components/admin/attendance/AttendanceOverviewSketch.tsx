"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  Clock3,
  LogIn,
  TrendingUp,
  UserX,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import {
  getSchoolEntryOverview,
  getSchoolEntryRoster,
  getSchoolEntryTrend,
  type RosterRow,
  type SchoolEntry,
  type SchoolEntryOverview,
  type TrendPoint,
} from "@/lib/school-entry";

const C = {
  present: "#10B981",
  late: "#F59E0B",
  absent: "#F43F5E",
  none: "#E4E4E7",
  accent: "#427AB5",
};

const GENDER = { boy: "#427AB5", girl: "#EC4899" };

function pct(part: number, total: number) {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

function rateColor(rate: number) {
  if (rate < 75) return C.absent;
  if (rate < 90) return C.late;
  return C.present;
}

/** How a roster row resolves for today — mirrors the counters in the page. */
type DayState = "present" | "absent" | "no-entry";
function dayState(entry: SchoolEntry | null): DayState {
  if (!entry || (!entry.checkInAt && !entry.status)) return "no-entry";
  if (entry.status === "ABSENT") return "absent";
  return "present";
}

/* ─── KPI card — matches the admin dashboard's MetricCards ─────────────── */

function KpiRow({ children }: { children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-3xl bg-linear-to-b from-white to-[#F7FAFF]">
      <div className="grid gap-px bg-zinc-200/70 sm:grid-cols-2 xl:grid-cols-4">
        {children}
      </div>
    </section>
  );
}

function Kpi({
  label,
  value,
  note,
  Icon,
  iconStyle,
}: {
  label: string;
  value: string | number;
  note?: string;
  Icon: LucideIcon;
  iconStyle: string;
}) {
  return (
    <div className="bg-linear-to-b from-white to-[#F7FAFF] p-4 sm:p-5">
      <p className="body-font text-sm text-zinc-500">{label}</p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <div>
          <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
            {value}
          </p>
          <p className="body-font mt-1 text-xs text-zinc-400">{note ?? " "}</p>
        </div>
        <div
          className={`inline-flex h-10 w-10 items-center justify-center rounded-full ${iconStyle}`}
        >
          <Icon size={18} strokeWidth={2.1} />
        </div>
      </div>
    </div>
  );
}

/* ─── 14-day trend ───────────────────────────────────────────────────── */

function TrendChart({ points }: { points: TrendPoint[] }) {
  const withData = points.filter((p) => p.total > 0);
  if (withData.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <CalendarClock size={22} className="mb-2 text-zinc-300" />
        <p className="body-font text-sm font-semibold text-zinc-500">
          No campus attendance recorded yet
        </p>
        <p className="body-font mt-0.5 text-xs text-zinc-400">
          The trend appears once gate scans or manual entries land.
        </p>
      </div>
    );
  }
  const gridlines = [100, 75, 50, 25, 0];
  return (
    <div className="flex flex-1 gap-2">
      <div className="relative w-7 shrink-0 body-font text-[9px] text-zinc-300">
        {gridlines.map((g) => (
          <span
            key={g}
            className="absolute right-0 -translate-y-1/2"
            style={{ bottom: `${g}%` }}
          >
            {g}
          </span>
        ))}
      </div>
      <div className="relative flex flex-1 items-end gap-1.5 sm:gap-2.5">
        {gridlines.map((g) => (
          <span
            key={g}
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-zinc-100"
            style={{ bottom: `${g}%` }}
          />
        ))}
        {points.map((p) => {
          const has = p.total > 0;
          const d = new Date(`${p.date}T00:00:00`);
          return (
            <div
              key={p.date}
              className="group relative z-10 flex h-full flex-1 flex-col items-center justify-end gap-2"
            >
              <div className="relative flex w-full max-w-9 flex-1 items-end">
                <div
                  className={`w-full rounded-t-md transition-colors ${
                    has
                      ? "bg-[#427AB5] group-hover:bg-[#315F91]"
                      : "bg-zinc-200"
                  }`}
                  style={{
                    height: has
                      ? `${Math.max(Math.min(p.rate, 100), 1.5)}%`
                      : "2%",
                  }}
                />
                {has && (
                  <div className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 rounded-md bg-[#1A1020] px-1.5 py-0.5 body-font text-[10px] font-bold text-white opacity-0 transition-opacity group-hover:opacity-100">
                    {p.rate}%
                  </div>
                )}
              </div>
              <span className="body-font text-[10px] text-zinc-400">
                {d.getDate()}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Boys : Girls — on-campus split, as a ratio ─────────────────────── */

function fmtRatio(a: number, b: number) {
  if (b > 0) return `${(a / b).toFixed(2)} : 1`;
  if (a > 0) return `${a} : 0`;
  return "—";
}

function GenderRatioCard({
  loading,
  boys,
  girls,
  boysPresent,
  girlsPresent,
}: {
  loading: boolean;
  boys: number;
  girls: number;
  boysPresent: number;
  girlsPresent: number;
}) {
  const onCampus = boysPresent + girlsPresent;
  const rows = [
    { label: "Boys", here: boysPresent, roll: boys, color: GENDER.boy },
    { label: "Girls", here: girlsPresent, roll: girls, color: GENDER.girl },
  ];

  return (
    <SketchCard className="flex flex-col border border-zinc-200/70 bg-white">
      <h3 className="atlas-font text-md font-black text-[#1A1020]">
        Boys : Girls
      </h3>
      <p className="body-font text-xs text-zinc-400">On campus today</p>

      <p className="atlas-font mt-3 text-4xl font-black leading-none tracking-tight text-[#1A1020]">
        {loading ? "—" : fmtRatio(boysPresent, girlsPresent)}
      </p>
      <p className="body-font mt-1 text-[11px] text-zinc-400">
        boys per girl on campus
      </p>

      <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">
        {!loading && onCampus > 0 && (
          <>
            <div
              style={{
                width: `${(boysPresent / onCampus) * 100}%`,
                backgroundColor: GENDER.boy,
              }}
            />
            <div
              style={{
                width: `${(girlsPresent / onCampus) * 100}%`,
                backgroundColor: GENDER.girl,
              }}
            />
          </>
        )}
      </div>

      <ul className="mt-4 flex-1 space-y-3">
        {rows.map((row) => (
          <li
            key={row.label}
            className="flex items-center justify-between body-font text-sm"
          >
            <span className="flex items-center gap-2 text-zinc-500">
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: row.color }}
              />
              {row.label}
            </span>
            <span className="tabular-nums font-semibold text-[#1A1020]">
              {loading ? "—" : row.here}
              <span className="ml-1 text-xs font-normal text-zinc-400">
                / {loading ? "—" : row.roll}
              </span>
            </span>
          </li>
        ))}
      </ul>

      <p className="mt-4 border-t border-zinc-100 pt-3 body-font text-[11px] text-zinc-400">
        Enrolment {loading ? "—" : fmtRatio(boys, girls)}
      </p>
    </SketchCard>
  );
}

/* ─── Classroom leaderboard — lowest campus attendance first ──────────── */

type ClassStat = {
  id: string;
  label: string;
  enrolled: number;
  present: number;
  late: number;
  absent: number;
  noEntry: number;
  recorded: number;
  boysPresent: number;
  girlsPresent: number;
  rate: number;
};

function buildClassStats(roster: RosterRow[]): ClassStat[] {
  const map = new Map<string, ClassStat>();
  for (const row of roster) {
    const id = row.section?.id ?? "unassigned";
    if (!map.has(id)) {
      const prefix = row.grade?.code ? `${row.grade.code} ` : "";
      map.set(id, {
        id,
        label: row.section ? `${prefix}${row.section.name}` : "Unassigned",
        enrolled: 0,
        present: 0,
        late: 0,
        absent: 0,
        noEntry: 0,
        recorded: 0,
        boysPresent: 0,
        girlsPresent: 0,
        rate: 0,
      });
    }
    const s = map.get(id)!;
    s.enrolled += 1;
    const state = dayState(row.entry);
    if (state === "no-entry") {
      s.noEntry += 1;
      continue;
    }
    s.recorded += 1;
    if (state === "absent") {
      s.absent += 1;
      continue;
    }
    s.present += 1;
    if (row.entry?.status === "LATE") s.late += 1;
    if (row.gender === "MALE") s.boysPresent += 1;
    else if (row.gender === "FEMALE") s.girlsPresent += 1;
  }
  for (const s of map.values()) {
    s.rate = s.enrolled > 0 ? Math.round((s.present / s.enrolled) * 100) : 0;
  }
  return [...map.values()];
}

function ClassroomLeaderboard({
  roster,
  loading,
  className = "",
}: {
  roster: RosterRow[];
  loading: boolean;
  className?: string;
}) {
  const { ranked, untracked } = useMemo(() => {
    const all = buildClassStats(roster);
    return {
      ranked: all
        .filter((c) => c.recorded > 0)
        .sort((a, b) => a.rate - b.rate || b.absent - a.absent),
      untracked: all.filter((c) => c.recorded === 0),
    };
  }, [roster]);

  const rows = ranked.slice(0, 8);

  return (
    <SketchCard
      className={`flex flex-col border border-zinc-200/70 bg-white ${className}`}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="atlas-font text-md font-black text-[#1A1020]">
            Needs attention
          </h3>
          <p className="body-font text-xs text-zinc-400">
            Classrooms with the lowest campus attendance today
          </p>
        </div>
        <Link
          href="/attendance/board"
          className="shrink-0 body-font text-xs font-semibold text-[#427AB5] hover:underline"
        >
          All classes
        </Link>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-10 animate-pulse rounded-xl bg-zinc-100"
            />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <p className="body-font py-8 text-center text-sm text-zinc-400">
          No campus attendance recorded yet today.
        </p>
      ) : (
        <ul className="-mx-2 flex-1 divide-y divide-zinc-100">
          {rows.map((c, i) => (
            <li key={c.id}>
              <Link
                href="/attendance/board"
                className="group flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-zinc-50"
              >
                <span className="w-4 shrink-0 text-center body-font text-xs font-bold text-zinc-300">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate body-font text-sm font-semibold text-[#1A1020]">
                    {c.label}
                  </p>
                  <p className="truncate body-font text-[11px] text-zinc-400">
                    {c.boysPresent} boys · {c.girlsPresent} girls
                    {c.noEntry > 0 ? ` · ${c.noEntry} no scan` : ""}
                  </p>
                </div>
                <span className="shrink-0 tabular-nums body-font text-xs text-zinc-500">
                  {c.present}/{c.enrolled}
                </span>
                <div className="hidden h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-zinc-200 sm:block">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${c.rate}%`,
                      backgroundColor: rateColor(c.rate),
                    }}
                  />
                </div>
                <span
                  className="w-10 shrink-0 text-right tabular-nums body-font text-xs font-bold"
                  style={{ color: rateColor(c.rate) }}
                >
                  {c.rate}%
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {!loading && untracked.length > 0 && (
        <p className="mt-3 border-t border-zinc-100 pt-3 body-font text-[11px] text-zinc-400">
          {untracked.length} classroom{untracked.length === 1 ? "" : "s"} not
          scanned yet today.
        </p>
      )}
    </SketchCard>
  );
}

/* ─── Component ───────────────────────────────────────────────────────── */

export default function AttendanceOverviewSketch() {
  const today = new Date().toISOString().slice(0, 10);
  const [overview, setOverview] = useState<SchoolEntryOverview | null>(null);
  const [roster, setRoster] = useState<RosterRow[]>([]);
  const [trend, setTrend] = useState<TrendPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getSchoolEntryOverview({ period: "month" }).catch(() => null),
      getSchoolEntryRoster({ date: today }).catch(() => []),
      getSchoolEntryTrend(14).catch(() => []),
    ])
      .then(([o, r, t]) => {
        setOverview(o);
        setRoster(r);
        setTrend(t);
      })
      .finally(() => setLoading(false));
  }, [today]);

  const c = useMemo(() => {
    let onCampus = 0;
    let checkedOut = 0;
    let late = 0;
    let absent = 0;
    let noEntry = 0;
    let boys = 0;
    let girls = 0;
    let boysPresent = 0;
    let girlsPresent = 0;
    for (const row of roster) {
      if (row.gender === "MALE") boys += 1;
      else if (row.gender === "FEMALE") girls += 1;

      const e = row.entry;
      const state = dayState(e);
      if (state === "no-entry") {
        noEntry += 1;
        continue;
      }
      if (state === "absent") {
        absent += 1;
        continue;
      }
      if (e?.checkOutAt) checkedOut += 1;
      else onCampus += 1;
      if (e?.status === "LATE") late += 1;
      if (row.gender === "MALE") boysPresent += 1;
      else if (row.gender === "FEMALE") girlsPresent += 1;
    }
    const present = onCampus + checkedOut;
    return {
      onCampus,
      checkedOut,
      present,
      late,
      absent,
      noEntry,
      boys,
      girls,
      boysPresent,
      girlsPresent,
      total: roster.length,
    };
  }, [roster]);

  const monthRate = overview?.attendanceRate ?? 0;
  const delta = useMemo(() => {
    const withData = trend.filter((p) => p.total > 0);
    if (withData.length < 4) return undefined;
    const half = Math.floor(withData.length / 2);
    const avg = (a: TrendPoint[]) =>
      a.reduce((s, p) => s + p.rate, 0) / a.length;
    return Math.round(avg(withData.slice(half)) - avg(withData.slice(0, half)));
  }, [trend]);

  return (
    <div className="flex min-h-full flex-col space-y-5">
      <AcademicsSectionHeader
        title="Attendance Overview"
        subtitle="Campus check-in / check-out at a glance — the authoritative on-campus record."
        breadcrumbs={["Attendance", "Overview"]}
        actions={
          <>
            <Link
              href="/attendance/board"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#427AB5] px-3.5 py-2 body-font text-xs font-semibold text-white transition hover:opacity-90"
            >
              Campus Entry <ArrowRight size={13} />
            </Link>
            <Link
              href="/attendance/report"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 body-font text-xs font-semibold text-zinc-600 transition hover:bg-zinc-50"
            >
              Reports
            </Link>
          </>
        }
      />

      {/* KPI row — same design as the admin dashboard */}
      <KpiRow>
        <Kpi
          label="On campus now"
          value={loading ? "—" : c.onCampus}
          note={
            loading
              ? undefined
              : `${c.boysPresent} boys · ${c.girlsPresent} girls present today`
          }
          Icon={LogIn}
          iconStyle="bg-sky-50 text-sky-700"
        />
        <Kpi
          label="Attendance rate — 30 days"
          value={loading ? "—" : `${monthRate}%`}
          note={
            overview
              ? `${overview.records} records${
                  delta !== undefined
                    ? ` · ${delta >= 0 ? "▲" : "▼"}${Math.abs(delta)}pp`
                    : ""
                }`
              : undefined
          }
          Icon={TrendingUp}
          iconStyle="bg-emerald-50 text-emerald-700"
        />
        <Kpi
          label="Late today"
          value={loading ? "—" : c.late}
          note={c.total ? `${pct(c.late, c.total)}% of students` : undefined}
          Icon={Clock3}
          iconStyle="bg-amber-50 text-amber-700"
        />
        <Kpi
          label="No entry today"
          value={loading ? "—" : c.noEntry}
          note={c.total ? `${pct(c.noEntry, c.total)}% unaccounted` : undefined}
          Icon={UserX}
          iconStyle="bg-rose-50 text-rose-700"
        />
      </KpiRow>

      <div className="grid flex-1 gap-4 lg:grid-cols-2 xl:grid-cols-[1.5fr_1fr]">
        <SketchCard className="flex flex-col border border-zinc-200/70 bg-white">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="atlas-font text-md font-black text-[#1A1020]">
                Attendance trend
              </h3>
              <p className="body-font text-xs text-zinc-400">
                Daily present + late rate, last 14 days
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF4FB] px-2.5 py-1 body-font text-[11px] font-semibold text-[#427AB5]">
              <span className="h-2 w-2 rounded-sm bg-[#427AB5]" /> Rate
            </span>
          </div>
          {loading ? (
            <div className="flex flex-1 items-end gap-2">
              {Array.from({ length: 14 }).map((_, i) => (
                <div
                  key={i}
                  className="flex-1 animate-pulse rounded-t-md bg-zinc-100"
                  style={{ height: `${30 + ((i * 37) % 60)}%` }}
                />
              ))}
            </div>
          ) : (
            <TrendChart points={trend} />
          )}
        </SketchCard>

        <GenderRatioCard
          loading={loading}
          boys={c.boys}
          girls={c.girls}
          boysPresent={c.boysPresent}
          girlsPresent={c.girlsPresent}
        />

        <ClassroomLeaderboard
          roster={roster}
          loading={loading}
          className="lg:col-span-2 xl:col-span-2"
        />
      </div>
    </div>
  );
}
