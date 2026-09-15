"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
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

type ScheduleForm = {
  timezone: string;
  startTime: string;
  endTime: string;
  schoolDays: number[];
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

const DEFAULTS: ScheduleForm = {
  timezone: "UTC",
  startTime: "08:00",
  endTime: "17:00",
  schoolDays: [1, 2, 3, 4, 5],
};

const inputClass =
  "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-[#1A1020] outline-none transition focus:border-[#427AB5] focus:ring-2 focus:ring-[#427AB5]/10 disabled:bg-zinc-50 disabled:text-zinc-400";

function sameSchedule(a: ScheduleForm, b: ScheduleForm) {
  return (
    a.timezone === b.timezone &&
    a.startTime === b.startTime &&
    a.endTime === b.endTime &&
    [...a.schoolDays].sort().join() === [...b.schoolDays].sort().join()
  );
}

export default function AttendanceScheduleSettingsSketch() {
  const { user } = useAuth();
  const canEdit = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  const [schedule, setSchedule] = useState<ScheduleForm>({
    ...DEFAULTS,
    timezone: user?.timezone ?? "UTC",
  });
  const [baseline, setBaseline] = useState<ScheduleForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  useEffect(() => {
    api
      .get<AttendanceSchedule>("/attendance/settings")
      .then((response) => {
        const value = response.data;
        const next: ScheduleForm = {
          timezone: value.timezone,
          startTime: value.startTime ?? DEFAULTS.startTime,
          endTime: value.endTime ?? DEFAULTS.endTime,
          schoolDays:
            value.schoolDays.length > 0
              ? value.schoolDays
              : DEFAULTS.schoolDays,
        };
        setSchedule(next);
        setBaseline(next);
      })
      .catch(() =>
        setMessage({ ok: false, text: "Could not load the schedule." }),
      )
      .finally(() => setLoading(false));
  }, []);

  const dirty = baseline ? !sameSchedule(baseline, schedule) : false;

  function update(patch: Partial<ScheduleForm>) {
    if (!canEdit) return;
    setMessage(null);
    setSchedule((current) => ({ ...current, ...patch }));
  }

  function toggleDay(day: number) {
    if (!canEdit) return;
    setMessage(null);
    setSchedule((current) => ({
      ...current,
      schoolDays: current.schoolDays.includes(day)
        ? current.schoolDays.filter((value) => value !== day)
        : [...current.schoolDays, day],
    }));
  }

  async function saveSchedule() {
    if (schedule.schoolDays.length === 0) {
      setMessage({ ok: false, text: "Select at least one operating day." });
      return;
    }
    if (schedule.startTime >= schedule.endTime) {
      setMessage({
        ok: false,
        text: "Start time must be earlier than the end time.",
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
      const next: ScheduleForm = {
        timezone: saved.timezone,
        startTime: saved.startTime ?? schedule.startTime,
        endTime: saved.endTime ?? schedule.endTime,
        schoolDays: saved.schoolDays,
      };
      setSchedule(next);
      setBaseline(next);
      setMessage({ ok: true, text: "Schedule saved." });
    } catch (error) {
      setMessage({
        ok: false,
        text:
          error instanceof Error
            ? error.message
            : "Could not save the schedule.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <AcademicsSectionHeader
        title="Attendance Settings"
        subtitle="The operating schedule campus check-in and registers use to flag late arrivals and close unmarked attendance."
        breadcrumbs={["Attendance", "Settings"]}
      />

      <div className="max-w-2xl">
        {loading ? (
          <p className="body-font py-16 text-center text-sm text-zinc-400">
            Loading schedule…
          </p>
        ) : (
          <div className="space-y-10">
            <section>
              <SectionLabel>School hours</SectionLabel>
              <div className="mt-3 divide-y divide-zinc-100 border-y border-zinc-100">
                <Field label="Start time" hint="Arrivals after this are late.">
                  <input
                    type="time"
                    value={schedule.startTime}
                    disabled={!canEdit}
                    onChange={(event) =>
                      update({ startTime: event.target.value })
                    }
                    className={inputClass}
                  />
                </Field>
                <Field
                  label="End time"
                  hint="Unmarked students turn absent after this."
                >
                  <input
                    type="time"
                    value={schedule.endTime}
                    disabled={!canEdit}
                    onChange={(event) =>
                      update({ endTime: event.target.value })
                    }
                    className={inputClass}
                  />
                </Field>
                <Field
                  label="Timezone"
                  hint="All attendance times resolve here."
                >
                  <input
                    list="school-timezones"
                    value={schedule.timezone}
                    disabled={!canEdit}
                    onChange={(event) =>
                      update({ timezone: event.target.value })
                    }
                    className={inputClass}
                  />
                  <datalist id="school-timezones">
                    {COMMON_TIMEZONES.map((timezone) => (
                      <option key={timezone} value={timezone} />
                    ))}
                  </datalist>
                </Field>
              </div>
            </section>

            <section>
              <SectionLabel>Operating days</SectionLabel>
              <p className="mt-1 body-font text-xs text-zinc-500">
                Attendance is only expected on the days you select.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {WEEKDAYS.map((day) => {
                  const selected = schedule.schoolDays.includes(day.value);
                  return (
                    <button
                      key={day.value}
                      type="button"
                      title={day.label}
                      disabled={!canEdit}
                      onClick={() => toggleDay(day.value)}
                      aria-pressed={selected}
                      className={`rounded-full px-3.5 py-1.5 body-font text-xs font-semibold transition disabled:cursor-default disabled:opacity-60 ${
                        selected
                          ? "bg-[#427AB5] text-white shadow-sm"
                          : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
                      }`}
                    >
                      {day.short}
                    </button>
                  );
                })}
              </div>
            </section>

            <p className="body-font text-xs leading-6 text-zinc-500">
              Arrivals after{" "}
              <strong className="font-semibold text-zinc-700">
                {schedule.startTime}
              </strong>{" "}
              are marked late. Students with no register by{" "}
              <strong className="font-semibold text-zinc-700">
                {schedule.endTime}
              </strong>{" "}
              become absent on operating days. Times resolve in{" "}
              <strong className="font-semibold text-zinc-700">
                {schedule.timezone}
              </strong>
              .
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-5">
              <p className="body-font text-xs">
                {message ? (
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      message.ok ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {message.ok && <Check size={13} />}
                    {message.text}
                  </span>
                ) : !canEdit ? (
                  <span className="text-zinc-400">
                    Only administrators can change this schedule.
                  </span>
                ) : dirty ? (
                  <span className="text-zinc-400">Unsaved changes</span>
                ) : (
                  <span className="text-zinc-300">All changes saved</span>
                )}
              </p>
              {canEdit && (
                <button
                  onClick={saveSchedule}
                  disabled={saving || !dirty}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#427AB5] px-4 py-2 body-font text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
                >
                  {saving ? "Saving…" : "Save changes"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h2 className="body-font text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
      {children}
    </h2>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div>
        <p className="body-font text-sm font-medium text-[#1A1020]">{label}</p>
        {hint && (
          <p className="body-font mt-0.5 text-xs text-zinc-400">{hint}</p>
        )}
      </div>
      <div className="w-full sm:w-56 sm:shrink-0">{children}</div>
    </div>
  );
}
