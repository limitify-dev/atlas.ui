"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle,
  Eye,
  ListOrdered,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import ClassMultiSelect from "@/components/admin/finance/ClassMultiSelect";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { getSections, getGrades, type Section } from "@/lib/classrooms";
import {
  consultationsApi,
  type ConsultationCapacityResult,
  type ConsultationConfig,
  type ConsultationPreview,
  type ConsultationSlotPreview,
} from "@/lib/consultations";
import type { Teacher } from "@/lib/teachers";

type TeacherOverrideMap = Record<
  string,
  { location: string; durationMinutes: number }
>;

const inputClass =
  "w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-zinc-700 outline-none placeholder-zinc-300 focus:border-zinc-400";
const labelClass = "body-font text-xs text-zinc-500 block mb-1";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function fmtDate(d?: string | null) {
  if (!d) return "—";
  try {
    const dateOnly = d.slice(0, 10);
    const date = new Date(`${dateOnly}T00:00:00`);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return d;
  }
}

function fmtDayShort(d?: string | null) {
  if (!d) return { day: "—", month: "" };
  try {
    const dateOnly = d.slice(0, 10);
    const date = new Date(`${dateOnly}T00:00:00`);
    if (Number.isNaN(date.getTime())) return { day: "—", month: "" };
    return {
      day: date.toLocaleDateString("en-GB", { day: "numeric" }),
      month: date.toLocaleDateString("en-GB", { month: "short" }).toUpperCase(),
    };
  } catch {
    return { day: "—", month: "" };
  }
}

function diffMinutes(start: string, end: string) {
  const parse = (v: string) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(v || "");
    return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
  };
  return Math.max(0, parse(end) - parse(start));
}

function perfBadgeCls(p: number) {
  if (p < 50) return "border-rose-200 bg-rose-50 text-rose-600";
  if (p < 70) return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-emerald-200 bg-emerald-50 text-emerald-700";
}

function targetClassesLabel(
  sectionIds: string[] | undefined,
  sections: (Section & { gradeName?: string })[],
): string {
  if (!sectionIds || sectionIds.length === 0) return "All classes";
  if (sectionIds.length === 1) {
    const s = sections.find((sec) => sec.id === sectionIds[0]);
    return s ? `${s.gradeName ?? ""} ${s.name}`.trim() : "1 class";
  }
  return `${sectionIds.length} classes`;
}

/** Distinct subjects a teacher's slots cover, "Class Teacher" pinned first. */
function uniqueSubjects(slots: ConsultationSlotPreview[]): string[] {
  const set = new Set(slots.map((s) => s.subject));
  return [...set].sort((a, b) => {
    if (a === "Class Teacher") return -1;
    if (b === "Class Teacher") return 1;
    return a.localeCompare(b);
  });
}

const emptyDraft = {
  date: todayIso(),
  startTime: "09:00",
  endTime: "17:00",
  defaultDuration: 15,
  defaultLocation: "School Campus",
  title: "Consultation Day",
  sectionIds: [] as string[],
  breakStartTime: "",
  breakDuration: 0,
};

type Tab = "rooms" | "queues";

export default function ConsultationsManagementSketch() {
  const [configs, setConfigs] = useState<ConsultationConfig[]>([]);
  const [loadingConfigs, setLoadingConfigs] = useState(true);
  const [selectedConfigId, setSelectedConfigId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const isNewDay = editing && selectedConfigId === null;

  const [draft, setDraft] = useState(emptyDraft);
  const [overrides, setOverrides] = useState<TeacherOverrideMap>({});
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherSearch, setTeacherSearch] = useState("");
  const [sections, setSections] = useState<(Section & { gradeName?: string })[]>([]);

  const [saving, setSaving] = useState(false);
  const [activating, setActivating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [preview, setPreview] = useState<ConsultationPreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("rooms");

  const [capacity, setCapacity] = useState<ConsultationCapacityResult | null>(
    null,
  );
  const [checkingCapacity, setCheckingCapacity] = useState(false);

  const [selectedTeacherName, setSelectedTeacherName] = useState<string | null>(null);
  const [selectedClassroomId, setSelectedClassroomId] = useState<string | null>(null);

  const loadPreview = useCallback(async (configId: string | null) => {
    if (!configId) {
      setPreview(null);
      return;
    }
    setLoadingPreview(true);
    try {
      const res = await consultationsApi.getPreview(configId);
      setPreview(res.data ?? null);
    } catch {
      setPreview(null);
    } finally {
      setLoadingPreview(false);
    }
  }, []);

  const loadConfigs = useCallback(async (preferId?: string | null) => {
    setLoadingConfigs(true);
    try {
      const res = await consultationsApi.listConfigs();
      const list = res.data ?? [];
      setConfigs(list);
      if (preferId !== undefined) setSelectedConfigId(preferId);
    } catch {
      setConfigs([]);
    } finally {
      setLoadingConfigs(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadConfigs();
    api
      .get<Teacher[]>("/teachers", { limit: 200, status: "ACTIVE" })
      .then((res) => setTeachers(res.data ?? []))
      .catch(() => setTeachers([]));

    Promise.all([getSections(), getGrades()])
      .then(([sectionsRes, gradesRes]) => {
        const gradeMap = new Map(
          (gradesRes.items ?? []).map((g) => [g.id, g]),
        );
        const withGradeName = (sectionsRes.items ?? []).map((s) => ({
          ...s,
          gradeName: gradeMap.get(s.gradeId)?.code ?? s.gradeName ?? "",
        }));
        withGradeName.sort((a, b) => {
          if (a.gradeName !== b.gradeName)
            return a.gradeName.localeCompare(b.gradeName);
          return a.name.localeCompare(b.name);
        });
        setSections(withGradeName);
      })
      .catch(() => setSections([]));
  }, [loadConfigs]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMessage(null);
    setError(null);

    if (isNewDay) {
      setDraft(emptyDraft);
      setOverrides({});
      setPreview(null);
      return;
    }

    const cfg = configs.find((c) => c.id === selectedConfigId);
    if (cfg) {
      setDraft({
        date: cfg.consultationDate.slice(0, 10),
        startTime: cfg.startTime,
        endTime: cfg.endTime,
        defaultDuration: cfg.defaultDurationMinutes,
        defaultLocation: cfg.defaultLocation,
        title: cfg.title,
        sectionIds: cfg.sectionIds ?? [],
        breakStartTime: cfg.breakStartTime ?? "",
        breakDuration: cfg.breakDurationMinutes ?? 0,
      });
      const map: TeacherOverrideMap = {};
      cfg.teacherOverrides?.forEach((o) => {
        map[o.teacherId] = {
          location: o.location || cfg.defaultLocation,
          durationMinutes: o.durationMinutes || cfg.defaultDurationMinutes,
        };
      });
      setOverrides(map);
    }
    void loadPreview(selectedConfigId);
  }, [selectedConfigId, configs, isNewDay, loadPreview]);

  // Live capacity feedback while editing — debounced so toggling several
  // classrooms in a row doesn't fire a request per click, and only runs
  // once the fields the check actually needs are filled in.
  useEffect(() => {
    if (!editing || !draft.date || !draft.startTime || !draft.endTime) {
      setCapacity(null);
      return;
    }

    const timer = window.setTimeout(() => {
      setCheckingCapacity(true);
      consultationsApi
        .checkCapacity({
          consultationDate: draft.date,
          startTime: draft.startTime,
          endTime: draft.endTime,
          defaultDurationMinutes: draft.defaultDuration,
          defaultLocation: draft.defaultLocation,
          title: draft.title,
          sectionIds: draft.sectionIds,
          breakStartTime: draft.breakStartTime || null,
          breakDurationMinutes: draft.breakDuration || 0,
          teacherOverrides: Object.entries(overrides).map(
            ([teacherId, v]) => ({
              teacherId,
              location: v.location,
              durationMinutes: v.durationMinutes,
            }),
          ),
        })
        .then((res) => setCapacity(res.data ?? null))
        .catch(() => setCapacity(null))
        .finally(() => setCheckingCapacity(false));
    }, 600);

    return () => window.clearTimeout(timer);
  }, [
    editing,
    draft.date,
    draft.startTime,
    draft.endTime,
    draft.defaultDuration,
    draft.defaultLocation,
    draft.title,
    draft.sectionIds,
    draft.breakStartTime,
    draft.breakDuration,
    overrides,
  ]);

  const setOverride = (
    teacherId: string,
    patch: Partial<{ location: string; durationMinutes: number }>,
  ) => {
    setOverrides((prev) => ({
      ...prev,
      [teacherId]: {
        location: prev[teacherId]?.location ?? draft.defaultLocation,
        durationMinutes:
          prev[teacherId]?.durationMinutes ?? draft.defaultDuration,
        ...patch,
      },
    }));
  };

  const removeOverride = (teacherId: string) => {
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[teacherId];
      return next;
    });
  };

  function handleNewDay() {
    setEditing(true);
    setSelectedConfigId(null);
  }

  function handleView(cfg: ConsultationConfig) {
    setEditing(false);
    setSelectedConfigId(cfg.id);
  }

  function handleEdit(cfg: ConsultationConfig) {
    setEditing(true);
    setSelectedConfigId(cfg.id);
  }

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const payload = {
        consultationDate: draft.date,
        startTime: draft.startTime,
        endTime: draft.endTime,
        defaultDurationMinutes: draft.defaultDuration,
        defaultLocation: draft.defaultLocation,
        title: draft.title,
        sectionIds: draft.sectionIds,
        breakStartTime: draft.breakStartTime || null,
        breakDurationMinutes: draft.breakDuration || 0,
        teacherOverrides: Object.entries(overrides).map(([teacherId, v]) => ({
          teacherId,
          location: v.location,
          durationMinutes: v.durationMinutes,
        })),
      };

      const res = isNewDay
        ? await consultationsApi.createConfig(payload)
        : await consultationsApi.updateConfig(selectedConfigId!, payload);

      setMessage(
        isNewDay
          ? "Consultation day created."
          : "Consultation day updated.",
      );
      setEditing(false);
      await loadConfigs(res.data.id);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to save the consultation day.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleActivate() {
    if (!selectedConfigId) return;
    setActivating(true);
    setError(null);
    try {
      await consultationsApi.activateConfig(selectedConfigId);
      setMessage("This is now the consultation day shown to parents.");
      await loadConfigs(selectedConfigId);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to set this day active.",
      );
    } finally {
      setActivating(false);
    }
  }

  async function handleDelete(id: string) {
    if (
      !window.confirm(
        "Delete this consultation day? Its teacher overrides will be removed too.",
      )
    )
      return;
    setDeletingId(id);
    setError(null);
    try {
      await consultationsApi.deleteConfig(id);
      const nextId = selectedConfigId === id ? null : selectedConfigId;
      setSelectedConfigId(nextId);
      await loadConfigs(nextId);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to delete this consultation day.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter((t) =>
      `${t.firstName} ${t.lastName}`.toLowerCase().includes(q),
    );
  }, [teachers, teacherSearch]);

  const groupedByTeacher = useMemo(() => {
    const teacherMap = new Map<
      string,
      {
        teacherName: string;
        location: string;
        slots: ConsultationSlotPreview[];
      }
    >();
    (preview?.items ?? []).forEach((item) => {
      const entry =
        teacherMap.get(item.teacherName) ??
        ({
          teacherName: item.teacherName,
          location: item.location,
          slots: [],
        } as {
          teacherName: string;
          location: string;
          slots: ConsultationSlotPreview[];
        });
      entry.slots.push(item);
      if (!entry.location) entry.location = item.location;
      teacherMap.set(item.teacherName, entry);
    });

    return [...teacherMap.entries()]
      .map(([teacherName, entry]) => ({
        teacherId: entry.slots[0]?.teacherId ?? "",
        teacherName,
        location: entry.location,
        subjects: uniqueSubjects(entry.slots),
        slots: entry.slots.sort((a, b) => a.startTime.localeCompare(b.startTime)),
      }))
      .sort((a, b) => a.teacherName.localeCompare(b.teacherName));
  }, [preview]);

  const classroomsForSelectedTeacher = useMemo(() => {
    if (!selectedTeacherName) return [];
    const teacherSlots = (preview?.items ?? []).filter(
      (item) => item.teacherName === selectedTeacherName,
    );
    const map = new Map<string, { id: string; name: string; slots: ConsultationSlotPreview[] }>();
    teacherSlots.forEach((slot) => {
      const key = slot.sectionId ?? "unassigned";
      const entry = map.get(key) ?? { id: key, name: slot.sectionName, slots: [] };
      entry.slots.push(slot);
      map.set(key, entry);
    });
    return [...map.entries()]
      .map(([id, entry]) => ({
        id,
        name: entry.name,
        count: entry.slots.length,
        timeRange: entry.slots.length > 0
          ? `${entry.slots[0].startTime}–${entry.slots[entry.slots.length - 1].endTime}`
          : "",
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [preview, selectedTeacherName]);

  const teacherRoomSummary = useMemo(() => {
    const map = new Map<string, ConsultationSlotPreview[]>();
    for (const item of preview?.items ?? []) {
      const arr = map.get(item.teacherName) ?? [];
      arr.push(item);
      map.set(item.teacherName, arr);
    }
    return [...map.entries()]
      .map(([teacherName, items]) => {
        // Full span across ALL of this teacher's slots, not just the first —
        // a teacher's queue mixes several classrooms, so the true end time
        // is whichever slot finishes last, not the first slot's own end.
        const start = items.reduce(
          (min, i) => (i.startTime < min ? i.startTime : min),
          items[0].startTime,
        );
        const end = items.reduce(
          (max, i) => (i.endTime > max ? i.endTime : max),
          items[0].endTime,
        );
        return {
          teacherName,
          location: items.find((i) => i.location)?.location ?? "",
          count: items.length,
          durationMin: diffMinutes(items[0].startTime, items[0].endTime),
          subjects: uniqueSubjects(items),
          start,
          end,
        };
      })
      .sort((a, b) => a.teacherName.localeCompare(b.teacherName));
  }, [preview]);

  const selectedConfig = configs.find((c) => c.id === selectedConfigId);
  const isViewing = !editing && !!selectedConfigId;

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Consultations"
        subtitle="Set up consultation days, give teachers a room and session length, and Atlas builds every teacher's queue — students with the lowest average are seen first."
        breadcrumbs={["Academics", "Consultations"]}
      />

      {message && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
          <CheckCircle size={14} className="text-emerald-600 shrink-0" />
          <p className="body-font text-xs font-semibold text-emerald-800">
            {message}
          </p>
          <button
            onClick={() => setMessage(null)}
            className="ml-auto text-emerald-600 hover:text-emerald-800"
          >
            <X size={12} />
          </button>
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
          <X size={14} className="text-rose-600 shrink-0" />
          <p className="body-font text-xs font-semibold text-rose-800">
            {error}
          </p>
        </div>
      )}

      {editing ? (
        <>
          <div className="flex items-center justify-between">
            <button
              onClick={() => {
                setEditing(false);
                if (configs.length === 0) setSelectedConfigId(null);
              }}
              className="inline-flex items-center gap-1.5 body-font text-xs font-semibold text-zinc-500 hover:text-zinc-700"
            >
              <ArrowLeft size={13} /> All consultation days
            </button>
            <button
              onClick={handleSave}
              disabled={saving || (capacity !== null && !capacity.fits)}
              title={
                capacity && !capacity.fits
                  ? "Fix the congestion warning below before saving"
                  : undefined
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1020] px-4 py-2 body-font text-xs font-semibold text-white hover:bg-[#2a1a30] transition-colors disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Save size={13} />
              )}
              {saving ? "Saving…" : isNewDay ? "Create Day" : "Save Changes"}
            </button>
          </div>

          <SketchCard className="border border-zinc-200/70 bg-white">
            <div className="flex items-center gap-2.5 mb-4">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF4FB] text-[#427AB5]">
                <CalendarClock size={15} />
              </span>
              <div>
                <p className="atlas-font text-base font-black text-[#1A1020]">
                  {isNewDay ? "New Consultation Day" : "Day Settings"}
                </p>
                <p className="body-font text-xs text-zinc-400">
                  Applies to every teacher on this day unless overridden below.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div>
                <label className={labelClass}>
                  Consultation date <span className="text-red-400">*</span>
                </label>
                <input
                  type="date"
                  value={draft.date}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, date: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>
                  Start time <span className="text-red-400">*</span>
                </label>
                <input
                  type="time"
                  value={draft.startTime}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, startTime: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>
                  End time{" "}
                  <span className="text-zinc-400">
                    (hard cutoff — no teacher can run past this)
                  </span>{" "}
                  <span className="text-red-400">*</span>
                </label>
                <input
                  type="time"
                  value={draft.endTime}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, endTime: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Session duration (min)</label>
                <input
                  type="number"
                  min={5}
                  step={5}
                  value={draft.defaultDuration}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      defaultDuration: Math.max(5, parseInt(e.target.value) || 15),
                    }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Default location</label>
                <input
                  type="text"
                  value={draft.defaultLocation}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, defaultLocation: e.target.value }))
                  }
                  placeholder="e.g. School Campus"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>
                  Title <span className="text-zinc-400">(shown to parents)</span>
                </label>
                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, title: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Break start time</label>
                <input
                  type="time"
                  value={draft.breakStartTime}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, breakStartTime: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Break duration (min)</label>
                <input
                  type="number"
                  min={0}
                  step={5}
                  value={draft.breakDuration}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      breakDuration: Math.max(
                        0,
                        parseInt(e.target.value) || 0,
                      ),
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-4">
              <label className={labelClass}>
                Target classes{" "}
                <span className="text-zinc-400">
                  (pick one or more classes, or leave empty for the whole
                  school)
                </span>
              </label>
              <ClassMultiSelect
                sections={sections}
                selectedIds={draft.sectionIds}
                onChange={(ids) =>
                  setDraft((d) => ({ ...d, sectionIds: ids }))
                }
              />
            </div>

            {/* Live capacity feedback */}
            <div className="mt-4">
              {checkingCapacity ? (
                <div className="flex items-center gap-2 rounded-xl border border-zinc-100 bg-zinc-50 px-3.5 py-2.5">
                  <Loader2 size={13} className="animate-spin text-zinc-400" />
                  <p className="body-font text-xs text-zinc-400">
                    Checking whether this fits {draft.startTime}–
                    {draft.endTime}…
                  </p>
                </div>
              ) : capacity && !capacity.fits ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      size={15}
                      className="mt-0.5 shrink-0 text-red-500"
                    />
                    <div>
                      <p className="body-font text-xs font-semibold text-red-700">
                        Doesn't fit — {capacity.overflowingTeachers.length}{" "}
                        teacher
                        {capacity.overflowingTeachers.length === 1 ? "" : "s"}{" "}
                        would run past {draft.endTime}
                      </p>
                      <p className="body-font mt-1 text-xs text-red-600">
                        Worst case:{" "}
                        <strong>
                          {capacity.overflowingTeachers[0]?.teacherName}
                        </strong>{" "}
                        finishes at{" "}
                        {capacity.overflowingTeachers[0]?.finishTime} (
                        {capacity.maxOverflowMinutes} min over). Remove some
                        classrooms, shorten the session duration, or extend
                        the end time.
                      </p>
                    </div>
                  </div>
                </div>
              ) : capacity && capacity.fits ? (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3.5 py-2.5">
                  <CheckCircle size={14} className="shrink-0 text-emerald-600" />
                  <p className="body-font text-xs text-emerald-700">
                    Fits — {capacity.studentCount} students across{" "}
                    {capacity.teacherCount} teachers, all within{" "}
                    {draft.startTime}–{draft.endTime}.
                  </p>
                </div>
              ) : null}
            </div>
          </SketchCard>

          <SketchCard className="border border-zinc-200/70 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF4FB] text-[#427AB5]">
                  <Users size={15} />
                </span>
                <div>
                  <p className="atlas-font text-base font-black text-[#1A1020]">
                    Teacher Rooms &amp; Durations
                  </p>
                  <p className="body-font text-xs text-zinc-400">
                    Edit a row to give that teacher their own room or session
                    length for this day.
                  </p>
                </div>
              </div>
              <div className="relative w-full max-w-56">
                <Search
                  size={12}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                />
                <input
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  placeholder="Search teacher…"
                  className="w-full rounded-xl border border-zinc-200 bg-white pl-8 pr-8 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-400 focus:border-zinc-400"
                />
                {teacherSearch && (
                  <button
                    onClick={() => setTeacherSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            {teachers.length === 0 ? (
              <p className="rounded-xl border border-dashed border-zinc-200 px-3 py-8 text-center body-font text-sm text-zinc-400">
                No active teachers found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-130 text-left">
                  <thead>
                    <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                      <th className="px-3 py-2.5">Teacher</th>
                      <th className="px-3 py-2.5">Location</th>
                      <th className="px-3 py-2.5 w-32">Duration (min)</th>
                      <th className="px-3 py-2.5 w-32 text-right">Setting</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTeachers.map((t) => {
                      const ov = overrides[t.id];
                      return (
                        <tr
                          key={t.id}
                          className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50 transition-colors"
                        >
                          <td className="px-3 py-2.5 body-font text-sm font-semibold text-[#1A1020]">
                            {t.firstName} {t.lastName}
                          </td>
                          <td className="px-3 py-2">
                            <div className="relative max-w-60">
                              <MapPin
                                size={11}
                                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-300 pointer-events-none"
                              />
                              <input
                                type="text"
                                value={ov?.location ?? draft.defaultLocation}
                                onChange={(e) =>
                                  setOverride(t.id, { location: e.target.value })
                                }
                                className="w-full rounded-lg border border-zinc-200 bg-white pl-7 pr-2 py-1.5 body-font text-xs text-zinc-700 outline-none focus:border-zinc-400"
                              />
                            </div>
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="number"
                              min={5}
                              step={5}
                              value={ov?.durationMinutes ?? draft.defaultDuration}
                              onChange={(e) =>
                                setOverride(t.id, {
                                  durationMinutes: Math.max(
                                    5,
                                    parseInt(e.target.value) ||
                                      draft.defaultDuration,
                                  ),
                                })
                              }
                              className="w-20 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 body-font text-xs text-zinc-700 outline-none focus:border-zinc-400"
                            />
                          </td>
                          <td className="px-3 py-2 text-right">
                            {ov ? (
                              <button
                                onClick={() => removeOverride(t.id)}
                                className="inline-flex items-center gap-1 rounded-full border border-[#427AB5]/30 bg-[#EEF4FB] px-2.5 py-0.5 body-font text-[11px] font-semibold text-[#2a5a8a] hover:bg-[#dcebfa] transition-colors"
                                title="Reset to default"
                              >
                                Custom <X size={9} />
                              </button>
                            ) : (
                              <span className="inline-flex rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 body-font text-[11px] font-semibold text-zinc-400">
                                Default
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredTeachers.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-3 py-6 text-center body-font text-xs text-zinc-400"
                        >
                          No teachers match your search.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </SketchCard>
        </>
      ) : isViewing && selectedConfig ? (
        <>
          <SketchCard className="border border-zinc-200/70 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSelectedConfigId(null)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-50"
                  title="All consultation days"
                >
                  <ArrowLeft size={14} />
                </button>
                <div className="flex items-baseline gap-2">
                  <span className="atlas-font text-2xl font-black text-[#1A1020] leading-none">
                    {fmtDayShort(selectedConfig.consultationDate).day}
                  </span>
                  <span className="body-font text-xs font-semibold text-zinc-400">
                    {fmtDayShort(selectedConfig.consultationDate).month}
                  </span>
                </div>
                <div>
                  <p className="atlas-font text-sm font-bold text-[#1A1020]">
                    {selectedConfig.title}
                  </p>
                  <p className="body-font text-[11px] text-zinc-400">
                    {selectedConfig.startTime}–{selectedConfig.endTime} ·{" "}
                    {selectedConfig.defaultLocation} ·{" "}
                    {targetClassesLabel(selectedConfig.sectionIds, sections)}
                    {selectedConfig.breakStartTime
                      ? ` · Break ${selectedConfig.breakStartTime} (${
                          selectedConfig.breakDurationMinutes ?? 0
                        } min)`
                      : ""}
                  </p>
                </div>
                {selectedConfig.isActive && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 body-font text-[10px] font-bold text-emerald-600">
                    <Eye size={9} /> LIVE
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {!selectedConfig.isActive && (
                  <button
                    onClick={handleActivate}
                    disabled={activating}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors disabled:opacity-50"
                  >
                    {activating ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Eye size={13} />
                    )}
                    Set as Active
                  </button>
                )}
                <button
                  onClick={() => handleEdit(selectedConfig)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors"
                >
                  <Pencil size={13} /> Edit
                </button>
              </div>
            </div>

            <div className="mt-4 flex gap-1.5 border-b border-zinc-200">
              <button
                onClick={() => setActiveTab("rooms")}
                className={cn(
                  "inline-flex items-center gap-1.5 border-b-2 px-3 py-2 body-font text-sm font-semibold transition-colors",
                  activeTab === "rooms"
                    ? "border-[#427AB5] text-[#1A1020]"
                    : "border-transparent text-zinc-400 hover:text-zinc-600",
                )}
              >
                <MapPin size={13} /> Teacher Rooms &amp; Durations
              </button>
              <button
                onClick={() => setActiveTab("queues")}
                className={cn(
                  "inline-flex items-center gap-1.5 border-b-2 px-3 py-2 body-font text-sm font-semibold transition-colors",
                  activeTab === "queues"
                    ? "border-[#427AB5] text-[#1A1020]"
                    : "border-transparent text-zinc-400 hover:text-zinc-600",
                )}
              >
                <ListOrdered size={13} /> Queues
              </button>
            </div>
          </SketchCard>

          {activeTab === "rooms" ? (
            <SketchCard className="border border-zinc-200/70 bg-white">
              <div className="flex items-center gap-2.5 mb-4">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF4FB] text-[#427AB5]">
                  <MapPin size={15} />
                </span>
                <div>
                  <p className="atlas-font text-base font-black text-[#1A1020]">
                    Teacher Rooms &amp; Durations
                  </p>
                  <p className="body-font text-xs text-zinc-400">
                    Each teacher&apos;s assigned room and session length for this
                    day.
                  </p>
                </div>
              </div>

              {loadingPreview ? (
                <div className="py-8 text-center">
                  <Loader2
                    size={18}
                    className="mx-auto animate-spin text-zinc-300 mb-2"
                  />
                  <p className="body-font text-xs text-zinc-400">Loading…</p>
                </div>
              ) : teacherRoomSummary.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-200 px-4 py-10 text-center">
                  <Users size={22} className="mx-auto text-zinc-300 mb-2" />
                  <p className="body-font text-sm font-semibold text-zinc-600">
                    No rooms yet
                  </p>
                  <p className="body-font text-xs text-zinc-400 mt-1">
                    Align teachers to classrooms and subjects first.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-160 text-left">
                    <thead>
                      <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                        <th className="px-3 py-2.5">Teacher</th>
                        <th className="px-3 py-2.5">Subject(s)</th>
                        <th className="px-3 py-2.5">Room / Location</th>
                        <th className="px-3 py-2.5 w-28 text-right">Sessions</th>
                        <th className="px-3 py-2.5 w-32 text-right">Per session</th>
                        <th className="px-3 py-2.5 w-32 text-right">Time span</th>
                      </tr>
                    </thead>
                    <tbody>
                      {teacherRoomSummary.map((row) => (
                        <tr
                          key={row.teacherName}
                          className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50 transition-colors"
                        >
                          <td className="px-3 py-2.5 body-font text-sm font-semibold text-[#1A1020]">
                            {row.teacherName}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex flex-wrap gap-1">
                              {row.subjects.map((s) => (
                                <span
                                  key={s}
                                  className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 body-font text-[10px] font-semibold text-zinc-600"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="inline-flex items-center gap-1 body-font text-sm text-zinc-600">
                              <MapPin size={11} className="text-zinc-400" />
                              {row.location || "—"}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right body-font text-sm text-zinc-600">
                            {row.count}
                          </td>
                          <td className="px-3 py-2.5 text-right body-font text-sm text-zinc-600">
                            {row.durationMin} min
                          </td>
                          <td className="px-3 py-2.5 text-right body-font text-sm text-zinc-500">
                            {row.start}–{row.end}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SketchCard>
          ) : (
            <SketchCard className="border border-zinc-200/70 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF4FB] text-[#427AB5]">
                    <ListOrdered size={15} />
                  </span>
                  <div>
                    <p className="atlas-font text-base font-black text-[#1A1020]">
                      Generated Queues
                    </p>
                    <p className="body-font text-xs text-zinc-400">
                      Drilldown to view teacher queues by classroom.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => void loadPreview(selectedConfigId)}
                  disabled={loadingPreview}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors disabled:opacity-50"
                >
                  <RefreshCw
                    size={12}
                    className={loadingPreview ? "animate-spin" : ""}
                  />
                  Refresh
                </button>
              </div>

              {loadingPreview ? (
                <div className="py-8 text-center">
                  <Loader2
                    size={18}
                    className="mx-auto animate-spin text-zinc-300 mb-2"
                  />
                  <p className="body-font text-xs text-zinc-400">Generating queues…</p>
                </div>
              ) : !preview?.configured || preview.items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-200 px-4 py-10 text-center">
                  <Users size={22} className="mx-auto text-zinc-300 mb-2" />
                  <p className="body-font text-sm font-semibold text-zinc-600">
                    No slots generated
                  </p>
                  <p className="body-font text-xs text-zinc-400 mt-1">
                    Align teachers to classrooms and subjects first — queues are
                    built from those links.
                  </p>
                </div>
              ) : selectedClassroomId ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => setSelectedClassroomId(null)}
                        className="inline-flex items-center gap-1.5 body-font text-xs font-semibold text-zinc-500 hover:text-zinc-700"
                      >
                        <ArrowLeft size={13} /> Classrooms
                      </button>
                      <span className="text-zinc-300">/</span>
                      <span className="body-font text-sm font-semibold text-zinc-500">
                        {selectedTeacherName}
                      </span>
                      <span className="text-zinc-300">/</span>
                      <p className="atlas-font text-base font-black text-[#1A1020]">
                        {classroomsForSelectedTeacher.find(
                          (c) => c.id === selectedClassroomId,
                        )?.name ?? "Classroom"}
                      </p>
                    </div>
                    <span className="body-font text-xs text-zinc-400">
                      {preview?.date && preview?.startTime
                        ? `${fmtDate(preview.date)} from ${preview.startTime}`
                        : ""}
                    </span>
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-zinc-200">
                    <table className="w-full min-w-150 text-left">
                      <thead>
                        <tr className="border-b border-zinc-200 bg-zinc-50/60 text-xs uppercase tracking-wide text-zinc-500">
                          <th className="px-3.5 py-2.5 w-10">#</th>
                          <th className="px-3.5 py-2.5">Student</th>
                          <th className="px-3.5 py-2.5">Subject</th>
                          <th className="px-3.5 py-2.5 w-28 text-right">
                            Performance
                          </th>
                          <th className="px-3.5 py-2.5 w-32 text-right">Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {groupedByTeacher
                          .find((t) => t.teacherName === selectedTeacherName)
                          ?.slots.filter(
                            (slot) =>
                              slot.sectionId === selectedClassroomId ||
                              (!slot.sectionId &&
                                selectedClassroomId === "unassigned"),
                          )
                          .map((slot, i) => (
                            <tr
                              key={`${slot.studentId}-${slot.startTime}`}
                              className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50 transition-colors"
                            >
                              <td className="px-3.5 py-2.5 body-font text-xs font-semibold text-zinc-300">
                                {i + 1}
                              </td>
                              <td className="px-3.5 py-2.5">
                                <p className="body-font text-sm font-semibold text-[#1A1020]">
                                  {slot.studentName}
                                </p>
                                {slot.studentCode && (
                                  <p className="body-font text-[10px] text-zinc-400">
                                    {slot.studentCode}
                                  </p>
                                )}
                              </td>
                              <td className="px-3.5 py-2.5 body-font text-sm text-zinc-500">
                                {slot.subject}
                              </td>
                              <td className="px-3.5 py-2.5 text-right">
                                <span
                                  className={cn(
                                    "inline-flex rounded-full border px-2 py-0.5 body-font text-[11px] font-semibold",
                                    perfBadgeCls(slot.performance),
                                  )}
                                >
                                  {slot.performance}%
                                </span>
                              </td>
                              <td className="px-3.5 py-2.5 text-right body-font text-sm text-zinc-500">
                                {slot.startTime}–{slot.endTime}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : selectedTeacherName ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedTeacherName(null)}
                        className="inline-flex items-center gap-1.5 body-font text-xs font-semibold text-zinc-500 hover:text-zinc-700"
                      >
                        <ArrowLeft size={13} /> Teachers
                      </button>
                      <span className="mx-2 text-zinc-300">/</span>
                      <p className="atlas-font text-base font-black text-[#1A1020]">
                        {selectedTeacherName}
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {classroomsForSelectedTeacher.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setSelectedClassroomId(c.id)}
                        className="rounded-xl border border-zinc-200 bg-white p-3.5 text-left hover:bg-zinc-50 transition-colors"
                      >
                        <p className="atlas-font text-sm font-bold text-[#1A1020]">
                          {c.name}
                        </p>
                        <p className="body-font text-xs text-zinc-400 mt-1">
                          {c.count} slot{c.count !== 1 ? "s" : ""} · {c.timeRange}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {groupedByTeacher.map((teacher) => {
                      const totalMinutes = teacher.slots.reduce(
                        (sum, s) => sum + diffMinutes(s.startTime, s.endTime),
                        0,
                      );
                      return (
                        <button
                          key={teacher.teacherId}
                          onClick={() => setSelectedTeacherName(teacher.teacherName)}
                          className="rounded-xl border border-zinc-200 bg-white p-3.5 text-left hover:bg-zinc-50 transition-colors"
                        >
                          <p className="atlas-font text-sm font-bold text-[#1A1020] truncate">
                            {teacher.teacherName}
                          </p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {teacher.subjects.map((s) => (
                              <span
                                key={s}
                                className="rounded-full border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 body-font text-[9px] font-semibold text-zinc-500"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                          <p className="body-font text-xs text-zinc-400 mt-1.5">
                            {teacher.slots.length} slot
                            {teacher.slots.length !== 1 ? "s" : ""} ·{" "}
                            {totalMinutes} min
                          </p>
                          <p className="body-font text-[10px] text-zinc-400 mt-1 truncate">
                            {teacher.location}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </SketchCard>
          )}
        </>
      ) : (
        <SketchCard className="bg-white">
          <div className="flex items-center justify-between mb-3">
            <p className="atlas-font text-base font-black text-[#1A1020]">
              Consultation Days
            </p>
            <button
              onClick={handleNewDay}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-1.5 body-font text-xs font-semibold text-white hover:bg-[#2a1a30] transition-colors"
            >
              <Plus size={13} /> New Day
            </button>
          </div>

          {loadingConfigs ? (
            <div className="py-6 text-center">
              <Loader2
                size={18}
                className="mx-auto animate-spin text-zinc-300 mb-2"
              />
              <p className="body-font text-xs text-zinc-400">Loading consultation days…</p>
            </div>
          ) : configs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-200 px-4 py-12 text-center">
              <CalendarClock size={24} className="mx-auto text-zinc-300 mb-3" />
              <p className="atlas-font text-sm font-bold text-[#1A1020]">
                No consultation days yet
              </p>
              <p className="body-font text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
                Create a consultation day to set the date, time and teacher
                rooms. Atlas will then generate each teacher&apos;s queue
                automatically.
              </p>
              <button
                onClick={handleNewDay}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1A1020] px-4 py-2 body-font text-xs font-semibold text-white hover:bg-[#2a1a30] transition-colors"
              >
                <Plus size={13} /> Create your first consultation day
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-120 text-left">
                <thead>
                  <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Title</th>
                    <th className="px-3 py-2.5">Start</th>
                    <th className="px-3 py-2.5">Location</th>
                    <th className="px-3 py-2.5">Classes</th>
                    <th className="px-3 py-2.5 text-right">Custom rooms</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {configs.map((cfg) => (
                    <tr
                      key={cfg.id}
                      className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50 transition-colors cursor-pointer"
                      onClick={() => handleView(cfg)}
                    >
                      <td className="px-3 py-3 body-font text-sm font-semibold text-[#1A1020]">
                        {fmtDate(cfg.consultationDate)}
                      </td>
                      <td className="px-3 py-3 body-font text-sm text-zinc-600">
                        {cfg.title}
                      </td>
                      <td className="px-3 py-3 body-font text-sm text-zinc-500">
                        {cfg.startTime}–{cfg.endTime}
                      </td>
                      <td className="px-3 py-3 body-font text-sm text-zinc-500">
                        {cfg.defaultLocation}
                      </td>
                      <td className="px-3 py-3 body-font text-sm text-zinc-500">
                        {targetClassesLabel(cfg.sectionIds, sections)}
                      </td>
                      <td className="px-3 py-3 text-right body-font text-sm text-zinc-500">
                        {cfg.teacherOverrides?.length ?? 0}
                      </td>
                      <td className="px-3 py-3">
                        {cfg.isActive ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 body-font text-[10px] font-bold text-emerald-600">
                            <Eye size={9} /> LIVE
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 body-font text-[10px] font-semibold text-zinc-400">
                            Draft
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div
                          className="flex items-center justify-end gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => handleView(cfg)}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-[11px] font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors"
                          >
                            <Eye size={11} /> View
                          </button>
                          <button
                            onClick={() => handleEdit(cfg)}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-[11px] font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors"
                          >
                            <Pencil size={11} /> Edit
                          </button>
                          <button
                            onClick={() => void handleDelete(cfg.id)}
                            disabled={deletingId === cfg.id}
                            className="inline-flex items-center justify-center h-7 w-7 rounded-lg border border-zinc-200 bg-white text-zinc-400 hover:text-rose-500 hover:border-rose-200 transition-colors disabled:opacity-50"
                            title="Delete this day"
                          >
                            {deletingId === cfg.id ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <Trash2 size={12} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SketchCard>
      )}
    </div>
  );
}