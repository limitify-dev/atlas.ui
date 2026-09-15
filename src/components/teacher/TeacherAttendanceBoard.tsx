"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Loader2,
  LogIn,
  LogOut,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getGrades, getSections, type Section } from "@/lib/classrooms";
import {
  getSchoolEntryRoster,
  recordManualEntry,
  type EntryStatus,
  type RosterRow,
} from "@/lib/school-entry";

/* ─── helpers ─────────────────────────────────────────────────── */

const STATUSES: { value: EntryStatus; label: string; active: string }[] = [
  {
    value: "PRESENT",
    label: "P",
    active: "border-emerald-500 bg-emerald-500 text-white",
  },
  {
    value: "ABSENT",
    label: "A",
    active: "border-rose-500 bg-rose-500 text-white",
  },
  {
    value: "LATE",
    label: "L",
    active: "border-amber-500 bg-amber-500 text-white",
  },
  {
    value: "EXCUSED",
    label: "E",
    active: "border-indigo-500 bg-indigo-500 text-white",
  },
];

function fmtTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function longDate(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

const todayISO = () => new Date().toISOString().slice(0, 10);

type GradeMeta = { id: string; name: string; code: string; level: number };

/* ─── status picker ──────────────────────────────────────────── */

function StatusButtons({
  row,
  savingId,
  onPick,
}: {
  row: RosterRow;
  savingId: string | null;
  onPick: (row: RosterRow, status: EntryStatus) => void;
}) {
  const st = row.entry?.status;
  const saving = savingId === row.studentId;
  // A teacher can only record a student with no entry yet — never
  // override one, including the gate's own. The backend enforces this
  // too (ForbiddenException); this just avoids the round-trip to find
  // that out.
  const locked = !!row.entry;
  return (
    <div className="flex items-center gap-1.5">
      {STATUSES.map((s) => (
        <button
          key={s.value}
          onClick={() => onPick(row, s.value)}
          disabled={saving || locked}
          aria-label={s.value}
          title={locked ? "Already recorded — ask an admin to change this" : undefined}
          className={`h-9 w-9 rounded-lg border body-font text-sm font-bold transition-colors disabled:opacity-40 sm:h-8 sm:w-8 ${
            st === s.value
              ? s.active
              : "border-zinc-200 text-zinc-500 hover:border-zinc-300"
          } ${locked && st !== s.value ? "cursor-not-allowed" : ""}`}
        >
          {s.label}
        </button>
      ))}
      {saving ? (
        <Loader2
          size={14}
          className="ml-1 shrink-0 animate-spin text-zinc-400"
        />
      ) : st ? (
        <Check size={14} className="ml-1 shrink-0 text-emerald-500" />
      ) : null}
    </div>
  );
}

/* ─── main ───────────────────────────────────────────────────── */

export default function TeacherAttendanceBoard() {
  const { user } = useAuth();
  const firstName = (user?.name ?? "").trim().split(/\s+/)[0];

  const [grades, setGrades] = useState<GradeMeta[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(true);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [date, setDate] = useState(todayISO());
  const [rows, setRows] = useState<RosterRow[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    Promise.allSettled([getGrades(), getSections()])
      .then(([g, s]) => {
        if (g.status === "fulfilled") {
          setGrades(
            (g.value.items ?? [])
              .map((x) => ({
                id: x.id,
                name: x.name,
                code: x.code,
                level: x.level,
              }))
              .sort((a, b) => a.level - b.level),
          );
        }
        if (s.status === "fulfilled") setSections(s.value.items ?? []);
      })
      .finally(() => setLoadingClasses(false));
  }, []);

  // Loading is toggled on by the actions that change the query (opening a
  // class, changing the date) — not inside this effect — so the effect body
  // never calls setState synchronously.
  useEffect(() => {
    if (!selectedId) return;
    let live = true;
    getSchoolEntryRoster({ date, sectionId: selectedId })
      .then((r) => live && setRows(r))
      .catch(() => live && setRows([]))
      .finally(() => live && setLoadingRoster(false));
    return () => {
      live = false;
    };
  }, [selectedId, date, reloadKey]);

  function openClass(id: string) {
    setSelectedId(id);
    setDate(todayISO());
    setRows([]);
    setLoadingRoster(true);
  }

  function changeDate(next: string) {
    if (next === date) return;
    setDate(next);
    setLoadingRoster(true);
  }

  function backToClasses() {
    setSelectedId(null);
    setRows([]);
  }

  async function setStatus(row: RosterRow, status: EntryStatus) {
    setSavingId(row.studentId);
    setRows((prev) =>
      prev.map((r) =>
        r.studentId === row.studentId
          ? {
              ...r,
              entry: {
                ...(r.entry ?? {
                  id: "tmp",
                  studentId: r.studentId,
                  date,
                  checkInAt: null,
                  checkOutAt: null,
                  checkInMethod: "MANUAL",
                  checkOutMethod: null,
                  checkInLocation: null,
                  checkOutLocation: null,
                  remarks: null,
                }),
                status,
              },
            }
          : r,
      ),
    );
    try {
      const saved = await recordManualEntry({
        studentId: row.studentId,
        date,
        status,
      });
      setRows((prev) =>
        prev.map((r) =>
          r.studentId === row.studentId ? { ...r, entry: saved } : r,
        ),
      );
    } catch {
      setReloadKey((k) => k + 1);
    } finally {
      setSavingId(null);
    }
  }

  /* grouped class cards for the landing view */
  const classGroups = useMemo(() => {
    const byGrade = new Map<
      string,
      { grade: GradeMeta | null; items: Section[] }
    >();
    for (const s of sections) {
      const g = grades.find((x) => x.id === s.gradeId) ?? null;
      const key = g?.id ?? "other";
      const bucket = byGrade.get(key) ?? { grade: g, items: [] };
      bucket.items.push(s);
      byGrade.set(key, bucket);
    }
    return Array.from(byGrade.values()).sort(
      (a, b) => (a.grade?.level ?? 99) - (b.grade?.level ?? 99),
    );
  }, [sections, grades]);

  const selected = sections.find((s) => s.id === selectedId) ?? null;
  const selectedGrade = grades.find((g) => g.id === selected?.gradeId) ?? null;
  const selectedLabel = selected
    ? `${selectedGrade?.code ? selectedGrade.code + " " : ""}${selected.name}`
    : "";

  const counts = useMemo(() => {
    let onCampus = 0;
    let out = 0;
    let noEntry = 0;
    for (const r of rows) {
      if (!r.entry?.checkInAt && !r.entry?.status) noEntry += 1;
      else if (r.entry?.checkOutAt) out += 1;
      else onCampus += 1;
    }
    return { onCampus, out, noEntry, total: rows.length };
  }, [rows]);

  const isToday = date === todayISO();

  /* ─── LANDING: pick a class ─────────────────────────────────── */
  if (!selectedId) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8">
        <div className="rounded-2xl bg-linear-to-b from-[#427AB5] to-[#3A6BA0] px-5 py-6 text-white sm:px-7 sm:py-7">
          <p className="body-font text-sm text-white/80">
            {greeting()}
            {firstName ? `, ${firstName}` : ""}
          </p>
          <h1 className="atlas-font mt-1 text-2xl font-black tracking-tight sm:text-3xl">
            Campus attendance
          </h1>
          <p className="body-font mt-1.5 text-sm text-white/85">
            {longDate(todayISO())} · pick a class to check who&rsquo;s in.
          </p>
        </div>

        {loadingClasses ? (
          <p className="body-font py-16 text-center text-sm text-zinc-400">
            Loading your classes…
          </p>
        ) : classGroups.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200/70 bg-white p-10 text-center">
            <Users size={22} className="mx-auto mb-3 text-zinc-300" />
            <p className="body-font text-sm font-semibold text-zinc-600">
              No classes yet
            </p>
            <p className="body-font mt-1 text-xs text-zinc-400">
              Ask an administrator to set up classrooms.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {classGroups.map(({ grade, items }) => (
              <div key={grade?.id ?? "other"}>
                <p className="mb-2 px-1 body-font text-xs font-semibold uppercase tracking-wide text-zinc-400">
                  {grade?.name ?? "Other"}
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {items.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => openClass(s.id)}
                      className="group flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3.5 text-left transition-colors hover:border-[#427AB5]/50 hover:bg-[#EEF4FB]"
                    >
                      <div className="min-w-0">
                        <p className="atlas-font text-base font-black text-[#1A1020]">
                          {grade?.code ? `${grade.code} ` : ""}
                          {s.name}
                        </p>
                        <p className="body-font mt-0.5 text-xs text-zinc-400">
                          {(s.studentCount ?? 0) === 0
                            ? "No students"
                            : `${s.studentCount} student${s.studentCount === 1 ? "" : "s"}`}
                        </p>
                      </div>
                      <ChevronRight
                        size={18}
                        className="shrink-0 text-zinc-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#427AB5]"
                      />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  /* ─── CLASS VIEW: the roster ────────────────────────────────── */
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6 lg:p-8">
      <button
        onClick={backToClasses}
        className="inline-flex items-center gap-1.5 body-font text-sm font-semibold text-[#406AAF] hover:text-[#1A1020]"
      >
        <ArrowLeft size={15} /> All classes
      </button>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="atlas-font text-2xl font-black tracking-tight text-[#1A1020]">
            {selectedLabel}
          </h1>
          <p className="body-font mt-0.5 text-sm text-zinc-500">
            {longDate(date)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={date}
            max={todayISO()}
            onChange={(e) => changeDate(e.target.value)}
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-[16px] text-zinc-700 outline-none focus:border-[#406AAF] sm:text-sm"
          />
          <button
            type="button"
            onClick={() => changeDate(todayISO())}
            disabled={isToday}
            className="shrink-0 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
          >
            Today
          </button>
        </div>
      </div>

      {/* summary tiles */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-3 text-center">
          <p className="atlas-font text-2xl font-black text-emerald-700">
            {counts.onCampus}
          </p>
          <p className="body-font mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700/80">
            <LogIn size={11} /> On campus
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-3 text-center">
          <p className="atlas-font text-2xl font-black text-amber-700">
            {counts.out}
          </p>
          <p className="body-font mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700/80">
            <LogOut size={11} /> Checked out
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 text-center">
          <p className="atlas-font text-2xl font-black text-zinc-600">
            {counts.noEntry}
          </p>
          <p className="body-font mt-0.5 text-[11px] font-semibold text-zinc-500">
            No entry yet
          </p>
        </div>
      </div>

      {/* roster */}
      <div className="rounded-2xl border border-zinc-200/70 bg-white">
        {loadingRoster ? (
          <p className="body-font py-14 text-center text-sm text-zinc-400">
            Loading roster…
          </p>
        ) : rows.length === 0 ? (
          <p className="body-font py-14 text-center text-sm text-zinc-400">
            No students in this class.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {rows.map((row) => (
              <li
                key={row.studentId}
                className="flex items-center justify-between gap-3 px-3 py-3 sm:px-4"
              >
                <div className="min-w-0">
                  <p className="body-font text-sm font-semibold text-[#1A1020]">
                    {row.name}
                  </p>
                  <p className="body-font text-[11px] text-zinc-400">
                    <span className="font-mono">{row.displayId}</span>
                    <span> · in {fmtTime(row.entry?.checkInAt ?? null)}</span>
                    <span> · out {fmtTime(row.entry?.checkOutAt ?? null)}</span>
                  </p>
                </div>
                <StatusButtons
                  row={row}
                  savingId={savingId}
                  onPick={setStatus}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="body-font px-1 text-[11px] text-zinc-400">
        P present · A absent · L late · E excused. Tap a letter to correct a
        missing gate scan.
      </p>
    </div>
  );
}
