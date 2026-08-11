"use client";

import { useEffect, useState } from "react";
import {
  CalendarDays,
  Check,
  Clock3,
  Globe2,
  Save,
  ShieldCheck,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

type AttendanceSchedule = {
  timezone: string;
  startTime: string | null;
  endTime: string | null;
  schoolDays: number[];
  configured: boolean;
};

const WEEKDAYS = [
  { value: 1, label: "Monday", short: "Mon" },
  { value: 2, label: "Tuesday", short: "Tue" },
  { value: 3, label: "Wednesday", short: "Wed" },
  { value: 4, label: "Thursday", short: "Thu" },
  { value: 5, label: "Friday", short: "Fri" },
  { value: 6, label: "Saturday", short: "Sat" },
  { value: 0, label: "Sunday", short: "Sun" },
];

const COMMON_TIMEZONES = [
  "UTC",
  "Africa/Kigali",
  "Africa/Kampala",
  "Africa/Nairobi",
  "Africa/Dar_es_Salaam",
  "Africa/Lagos",
  "Africa/Johannesburg",
  "Europe/London",
  "America/New_York",
  "Asia/Dubai",
];

const inputClass =
  "mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 body-font text-sm text-[#1A1020] outline-none transition focus:border-[#427AB5] focus:ring-2 focus:ring-[#427AB5]/10";

export default function AcademicSettingsSketch() {
  const { user } = useAuth();
  const canEdit = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
  const [schedule, setSchedule] = useState({
    timezone: user?.timezone ?? "UTC",
    startTime: "08:00",
    endTime: "17:00",
    schoolDays: [1, 2, 3, 4, 5],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    api
      .get<AttendanceSchedule>("/attendance/settings")
      .then((response) => {
        const value = response.data;
        setSchedule({
          timezone: value.timezone,
          startTime: value.startTime ?? "08:00",
          endTime: value.endTime ?? "17:00",
          schoolDays:
            value.schoolDays.length > 0 ? value.schoolDays : [1, 2, 3, 4, 5],
        });
      })
      .catch(() =>
        setMessage({ ok: false, text: "Could not load school settings." }),
      )
      .finally(() => setLoading(false));
  }, []);

  function toggleDay(day: number) {
    if (!canEdit) return;
    setSchedule((current) => ({
      ...current,
      schoolDays: current.schoolDays.includes(day)
        ? current.schoolDays.filter((value) => value !== day)
        : [...current.schoolDays, day],
    }));
  }

  async function saveSchedule() {
    if (schedule.schoolDays.length === 0) {
      setMessage({ ok: false, text: "Select at least one school day." });
      return;
    }
    if (schedule.startTime >= schedule.endTime) {
      setMessage({
        ok: false,
        text: "School start time must be earlier than the end time.",
      });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const response = await api.patch<AttendanceSchedule>(
        "/attendance/settings",
        schedule,
      );
      const saved = response.data;
      setSchedule({
        timezone: saved.timezone,
        startTime: saved.startTime ?? schedule.startTime,
        endTime: saved.endTime ?? schedule.endTime,
        schoolDays: saved.schoolDays,
      });
      setMessage({ ok: true, text: "School schedule updated." });
    } catch (error) {
      setMessage({
        ok: false,
        text:
          error instanceof Error
            ? error.message
            : "Could not update the school schedule.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="School Settings"
        subtitle="Set the operating schedule used by attendance."
        breadcrumbs={["Academics", "School Settings"]}
      />

      <div className="max-w-4xl">
        <section className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white">
          <div className="flex flex-col gap-4 border-b border-zinc-100 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#427AB5]/10 text-[#427AB5]">
                <Clock3 size={18} />
              </span>
              <div>
                <h2 className="atlas-font text-base font-black text-[#1A1020]">
                  School day
                </h2>
                <p className="mt-1 body-font text-xs leading-5 text-zinc-500">
                  These hours determine late arrivals and when unmarked
                  attendance closes.
                </p>
              </div>
            </div>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 body-font text-[11px] font-semibold text-emerald-700">
              <ShieldCheck size={12} />
              Tenant-wide setting
            </span>
          </div>

          {loading ? (
            <div className="px-6 py-12 text-center body-font text-sm text-zinc-400">
              Loading school schedule…
            </div>
          ) : (
            <>
              <div className="px-6 py-6">
                <div className="grid gap-5 md:grid-cols-[1fr_1fr_1.35fr]">
                  <label className="body-font text-xs font-semibold text-zinc-600">
                    <span className="flex items-center gap-1.5">
                      <Clock3 size={12} className="text-zinc-400" />
                      Start time
                    </span>
                    <input
                      type="time"
                      value={schedule.startTime}
                      disabled={!canEdit}
                      onChange={(event) =>
                        setSchedule((current) => ({
                          ...current,
                          startTime: event.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </label>

                  <label className="body-font text-xs font-semibold text-zinc-600">
                    <span className="flex items-center gap-1.5">
                      <Clock3 size={12} className="text-zinc-400" />
                      End time
                    </span>
                    <input
                      type="time"
                      value={schedule.endTime}
                      disabled={!canEdit}
                      onChange={(event) =>
                        setSchedule((current) => ({
                          ...current,
                          endTime: event.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </label>

                  <label className="body-font text-xs font-semibold text-zinc-600">
                    <span className="flex items-center gap-1.5">
                      <Globe2 size={12} className="text-zinc-400" />
                      Timezone
                    </span>
                    <input
                      list="school-timezones"
                      value={schedule.timezone}
                      disabled={!canEdit}
                      onChange={(event) =>
                        setSchedule((current) => ({
                          ...current,
                          timezone: event.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                    <datalist id="school-timezones">
                      {COMMON_TIMEZONES.map((timezone) => (
                        <option key={timezone} value={timezone} />
                      ))}
                    </datalist>
                  </label>
                </div>

                <div className="mt-7 border-t border-zinc-100 pt-6">
                  <div className="flex items-center gap-2">
                    <CalendarDays size={14} className="text-zinc-400" />
                    <p className="body-font text-xs font-semibold text-zinc-600">
                      Operating days
                    </p>
                  </div>
                  <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7">
                    {WEEKDAYS.map((day) => {
                      const selected = schedule.schoolDays.includes(day.value);
                      return (
                        <button
                          key={day.value}
                          type="button"
                          title={day.label}
                          disabled={!canEdit}
                          onClick={() => toggleDay(day.value)}
                          className={`relative rounded-xl border px-2 py-3 body-font text-xs font-semibold transition ${
                            selected
                              ? "border-[#427AB5] bg-[#427AB5] text-white"
                              : "border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50"
                          } disabled:cursor-default`}
                        >
                          {selected && (
                            <Check
                              size={10}
                              className="absolute right-1.5 top-1.5 opacity-70"
                            />
                          )}
                          {day.short}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-6 flex items-start gap-3 rounded-xl bg-zinc-50 px-4 py-3">
                  <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-[#427AB5]" />
                  <p className="body-font text-xs leading-5 text-zinc-500">
                    Arrivals after <strong>{schedule.startTime}</strong> are
                    late. Students without an attendance mark remain pending
                    until <strong>{schedule.endTime}</strong>, then become
                    absent on operating days. All times use{" "}
                    <strong>{schedule.timezone}</strong>.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 bg-zinc-50/40 px-6 py-4">
                <div>
                  {message && (
                    <p
                      className={`body-font text-xs font-medium ${
                        message.ok ? "text-emerald-700" : "text-rose-600"
                      }`}
                    >
                      {message.text}
                    </p>
                  )}
                  {!canEdit && (
                    <p className="body-font text-xs text-zinc-400">
                      Only tenant administrators can change this schedule.
                    </p>
                  )}
                </div>
                {canEdit && (
                  <button
                    onClick={saveSchedule}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1A1020] px-4 py-2.5 body-font text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                  >
                    <Save size={13} />
                    {saving ? "Saving…" : "Save School Schedule"}
                  </button>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
