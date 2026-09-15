"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  BookOpen,
  CalendarClock,
  Camera,
  ChevronLeft,
  ClipboardList,
  CreditCard,
  GraduationCap,
  Loader2,
  Mail,
  Pencil,
  Phone,
  School2,
  UserRound,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { resendTeacherInvite, updateTeacher } from "@/lib/teachers";
import EditTeacherDrawer, {
  type EditableTeacher,
} from "./EditTeacherDrawer";
import {
  WEEK_DAYS,
  createEntry,
  deleteEntry,
  getEntries,
  getPeriods,
  updateEntry,
  type DayOfWeek,
  type TimetableEntry,
  type TimetablePeriod,
} from "@/lib/timetable";

// ─── Types ────────────────────────────────────────────────────────────────────

type ApiTeacher = {
  id: string;
  teacherId?: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  photoUrl?: string | null;
  department?: string | null;
  specialization?: string | null;
  qualification?: string | null;
  gender?: string | null;
  joiningDate?: string | null;
  status?: string;
  card?: { cardNumber?: string; status?: string } | null;
};

type AlignmentSection = {
  id: string;
  name: string;
  gradeId: string;
  grade?: { id: string; name: string; code?: string };
};
type AlignmentSubject = { id: string; name: string; code: string; gradeId: string };

type Assessment = {
  id: string;
  title: string;
  kind: "Exam" | "Assignment";
  className: string;
  subject: string;
  date: string;
  status: string;
  sectionId?: string;
  subjectId?: string;
  teacherId?: string;
};

const TABS = ["Overview", "Timetable", "Assessments"] as const;
type Tab = (typeof TABS)[number];

function fmtDate(d?: string | null) {
  if (!d) return "—";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function TeachersSectionSketch() {
  const params = useParams();
  const teacherId = (Array.isArray(params?.id) ? params.id[0] : params?.id) ?? "";

  const [teacher, setTeacher] = useState<ApiTeacher | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoRef = useRef<HTMLInputElement>(null);
  const [sections, setSections] = useState<AlignmentSection[]>([]);
  const [subjects, setSubjects] = useState<AlignmentSubject[]>([]);
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [periods, setPeriods] = useState<TimetablePeriod[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("Overview");
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState<string | null>(null);

  // Timetable cell editor
  const [editingCell, setEditingCell] = useState<{ periodId: string; day: DayOfWeek } | null>(null);
  const [cellDraft, setCellDraft] = useState<{ sectionId: string; subjectId: string; room: string }>({
    sectionId: "",
    subjectId: "",
    room: "",
  });
  const [cellBusy, setCellBusy] = useState(false);
  const [cellError, setCellError] = useState<string | null>(null);

  function reloadTimetable() {
    return getEntries({ teacherId })
      .then(setTimetable)
      .catch(() => setTimetable([]));
  }

  useEffect(() => {
    if (!teacherId) return;
    setIsLoading(true);
    setError(null);

    api
      .get<ApiTeacher>(`/teachers/${teacherId}`)
      .then((res) => setTeacher(res.data))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load teacher."))
      .finally(() => setIsLoading(false));

    api
      .get<any>(`/academics/teacher-alignments/${teacherId}`)
      .then((res) => {
        setSections(res.data?.sections ?? []);
        setSubjects(res.data?.subjects ?? []);
      })
      .catch(() => {
        setSections([]);
        setSubjects([]);
      });

    getEntries({ teacherId })
      .then(setTimetable)
      .catch(() => setTimetable([]));

    getPeriods()
      .then(setPeriods)
      .catch(() => setPeriods([]));
  }, [teacherId]);

  // Assessments scoped to the teacher's classes/subjects
  useEffect(() => {
    if (sections.length === 0 && subjects.length === 0) {
      setAssessments([]);
      return;
    }
    const secIds = new Set(sections.map((s) => s.id));
    const subIds = new Set(subjects.map((s) => s.id));
    Promise.allSettled([
      api.get<any[]>("/academics/exams"),
      api.get<any[]>("/academics/assignments"),
    ]).then(([examsRes, assignmentsRes]) => {
      const buildClassName = (item: any): string => {
        const gradeCode = item.grade?.code ?? "";
        const gradeName = item.grade?.name ?? "";
        const sectionName = item.section?.name ?? "";
        if (gradeCode && sectionName) return `${gradeCode}${sectionName}`;
        if (gradeName && sectionName) return `${gradeName} ${sectionName}`;
        if (gradeName) return gradeName;
        return "—";
      };

      const exams =
        examsRes.status === "fulfilled" && Array.isArray(examsRes.value.data)
          ? examsRes.value.data.map((e: any): Assessment => ({
              id: e.id,
              title: e.title,
              kind: "Exam",
              className: buildClassName(e),
              subject: e.subject?.name || subjects.find((s) => s.id === e.subjectId)?.name || "General",
              date: (e.examDate || e.createdAt || "").slice(0, 10),
              status: e.status || "DRAFT",
              sectionId: e.sectionId,
              subjectId: e.subjectId,
              teacherId: e.teacherId,
            }))
          : [];
      const assignments =
        assignmentsRes.status === "fulfilled" && Array.isArray(assignmentsRes.value.data)
          ? assignmentsRes.value.data.map((a: any): Assessment => ({
              id: a.id,
              title: a.title,
              kind: "Assignment",
              className: buildClassName(a),
              subject: a.subject?.name || subjects.find((s) => s.id === a.subjectId)?.name || "General",
              date: (a.dueDate || a.createdAt || "").slice(0, 10),
              status: a.status || "DRAFT",
              sectionId: a.sectionId,
              subjectId: a.subjectId,
              teacherId: a.teacherId,
            }))
          : [];
      const mine = [...exams, ...assignments].filter((a) => {
        // Prefer direct teacherId match if available
        if (a.teacherId) return a.teacherId === teacherId;
        // Fallback: section must be one this teacher teaches, AND subject must match (if specified)
        return (
          !!a.sectionId &&
          secIds.has(a.sectionId) &&
          (!a.subjectId || subIds.has(a.subjectId))
        );
      });
      setAssessments(mine);
    });
  }, [sections, subjects]);

  const name = teacher ? `${teacher.firstName} ${teacher.lastName}`.trim() : "";
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");

  const entryByCell = useMemo(() => {
    const map = new Map<string, TimetableEntry>();
    for (const e of timetable) map.set(`${e.dayOfWeek}|${e.periodId}`, e);
    return map;
  }, [timetable]);

  const sectionLabel = (s: AlignmentSection) =>
    `${s.grade?.code ? `${s.grade.code} ` : ""}${s.name}`;

  const draftSection = sections.find((s) => s.id === cellDraft.sectionId);
  const subjectsForDraft = useMemo(
    () => (draftSection ? subjects.filter((s) => s.gradeId === draftSection.gradeId) : subjects),
    [subjects, draftSection],
  );

  function openCell(periodId: string, day: DayOfWeek) {
    const existing = entryByCell.get(`${day}|${periodId}`);
    setEditingCell({ periodId, day });
    setCellError(null);
    setCellDraft({
      sectionId: existing?.sectionId ?? "",
      subjectId: existing?.subjectId ?? "",
      room: existing?.room ?? "",
    });
  }

  async function saveCell() {
    if (!editingCell) return;
    if (!cellDraft.sectionId) {
      setCellError("Choose one of this teacher's classes.");
      return;
    }
    setCellBusy(true);
    setCellError(null);
    const existing = entryByCell.get(`${editingCell.day}|${editingCell.periodId}`);
    try {
      if (existing) {
        await updateEntry(existing.id, {
          subjectId: cellDraft.subjectId || null,
          room: cellDraft.room || null,
          periodId: editingCell.periodId,
          dayOfWeek: editingCell.day,
        });
      } else {
        await createEntry({
          sectionId: cellDraft.sectionId,
          periodId: editingCell.periodId,
          dayOfWeek: editingCell.day,
          subjectId: cellDraft.subjectId || undefined,
          teacherId: teacherId, // schedule this teacher
          room: cellDraft.room || undefined,
        });
      }
      setEditingCell(null);
      await reloadTimetable();
    } catch (err) {
      setCellError(err instanceof Error ? err.message : "Failed to save lesson.");
    } finally {
      setCellBusy(false);
    }
  }

  async function clearCell() {
    if (!editingCell) return;
    const existing = entryByCell.get(`${editingCell.day}|${editingCell.periodId}`);
    if (!existing) {
      setEditingCell(null);
      return;
    }
    setCellBusy(true);
    try {
      await deleteEntry(existing.id);
      setEditingCell(null);
      await reloadTimetable();
    } finally {
      setCellBusy(false);
    }
  }

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !teacher) return;
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("photo", file);
      const updated = await updateTeacher(teacher.id, fd);
      setTeacher((prev) => (prev ? { ...prev, ...updated } : prev));
    } catch {
      // keep current photo on failure
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  }

  async function handleResendInvite() {
    if (!teacher) return;
    setResending(true);
    setResendMsg(null);
    try {
      const res = await resendTeacherInvite(teacher.id);
      setResendMsg(`Invite re-sent to ${res.email}.`);
    } catch (e) {
      setResendMsg(
        e instanceof Error ? e.message : "Could not re-send the invite.",
      );
    } finally {
      setResending(false);
    }
  }

  if (isLoading && !teacher) {
    return (
      <div className="p-4 sm:p-6">
        <p className="body-font text-sm text-zinc-400">Loading teacher…</p>
      </div>
    );
  }

  if (error || !teacher) {
    return (
      <div className="p-4 sm:p-6 space-y-3">
        <Link href="/teachers" className="inline-flex items-center gap-1.5 body-font text-sm text-zinc-400 hover:text-[#1A1020]">
          <ChevronLeft size={15} /> Back to Teachers
        </Link>
        <p className="body-font text-sm text-zinc-600">{error ?? "Teacher not found."}</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <Link href="/teachers" className="inline-flex items-center gap-1.5 body-font text-sm text-zinc-400 hover:text-[#1A1020] transition-colors">
        <ChevronLeft size={15} /> Back to Teachers
      </Link>

      <div className="grid gap-4 xl:items-start xl:grid-cols-[330px_minmax(0,1fr)]">
        {/* ── Bio card ─────────────────────────────────────────────────────── */}
        <aside className="min-w-0 xl:sticky xl:top-6 xl:self-start">
          <div className="rounded-2xl bg-white border border-zinc-200/70 p-5">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowEdit(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 py-1 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
              >
                <Pencil size={12} /> Edit
              </button>
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="relative h-20 w-20">
                {teacher.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={teacher.photoUrl}
                    alt={name}
                    className="h-20 w-20 rounded-full object-cover border-2 border-zinc-100"
                  />
                ) : (
                  <div className="h-20 w-20 rounded-full bg-[#406AAF] flex items-center justify-center text-white text-2xl font-bold">
                    {initials || <UserRound size={26} />}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => photoRef.current?.click()}
                  disabled={uploadingPhoto}
                  className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-[#406AAF] text-white shadow hover:bg-[#3059a0] disabled:opacity-60"
                  aria-label="Change photo"
                >
                  {uploadingPhoto ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Camera size={13} />
                  )}
                </button>
                <input
                  ref={photoRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoChange}
                />
              </div>
              <p className="atlas-font mt-3 text-lg font-black text-[#1A1020]">{name}</p>
              <p className="body-font text-xs text-zinc-400">
                {teacher.teacherId ? `${teacher.teacherId} · ` : ""}
                {teacher.department || "Teacher"}
              </p>
              <span
                className={`mt-2 inline-flex items-center rounded-full border px-2.5 py-0.5 body-font text-[11px] font-semibold ${
                  teacher.status === "ACTIVE" || !teacher.status
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-zinc-200 bg-zinc-50 text-zinc-500"
                }`}
              >
                {teacher.status ?? "ACTIVE"}
              </span>

              {teacher.status === "PENDING" && (
                <div className="mt-2 flex flex-col items-center gap-1">
                  <button
                    onClick={handleResendInvite}
                    disabled={resending}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 body-font text-[11px] font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
                  >
                    {resending && <Loader2 size={11} className="animate-spin" />}
                    Resend invite
                  </button>
                  {resendMsg && (
                    <p className="body-font text-[10px] text-zinc-400">
                      {resendMsg}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="mt-4 space-y-2.5 border-t border-zinc-100 pt-4">
              {[
                { Icon: GraduationCap, label: "Specialization", value: teacher.specialization },
                { Icon: BookOpen, label: "Qualification", value: teacher.qualification },
                { Icon: Mail, label: "Email", value: teacher.email },
                { Icon: Phone, label: "Phone", value: teacher.phone },
                { Icon: CalendarClock, label: "Joined", value: fmtDate(teacher.joiningDate) },
                {
                  Icon: CreditCard,
                  label: "Staff Card",
                  value: teacher.card?.cardNumber
                    ? `${teacher.card.cardNumber}${teacher.card.status ? ` · ${teacher.card.status}` : ""}`
                    : "Not issued",
                },
              ].map(({ Icon, label, value }) => (
                <div key={label} className="flex items-start gap-2.5">
                  <Icon size={13} className="mt-0.5 text-zinc-300 shrink-0" />
                  <div className="min-w-0">
                    <p className="body-font text-[10px] uppercase tracking-wide text-zinc-400">{label}</p>
                    <p className="body-font text-xs font-medium text-[#1A1020] truncate">{value || "—"}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* ── Tabs ─────────────────────────────────────────────────────────── */}
        <section className="min-w-0 space-y-4">
          <div className="flex items-center gap-1 bg-zinc-50 border border-zinc-200/70 rounded-2xl p-1">
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`whitespace-nowrap shrink-0 px-4 py-2 rounded-xl text-sm font-medium body-font transition-all ${
                  activeTab === tab ? "bg-white text-[#1A1020] shadow-sm" : "text-zinc-400 hover:text-zinc-600"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {activeTab === "Overview" && (
            <div className="space-y-4">
              {/* Stat cards */}
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: "Classes", value: sections.length, Icon: School2 },
                  { label: "Subjects", value: subjects.length, Icon: BookOpen },
                  { label: "Weekly Lessons", value: timetable.length, Icon: CalendarClock },
                  { label: "Assessments", value: assessments.length, Icon: ClipboardList },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl bg-white border border-zinc-200/70 p-4">
                    <div className="flex items-center justify-between">
                      <p className="body-font text-xs text-zinc-400">{s.label}</p>
                      <s.Icon size={15} className="text-[#406AAF]" />
                    </div>
                    <p className="atlas-font mt-2 text-2xl font-black text-[#1A1020]">{s.value}</p>
                  </div>
                ))}
              </div>

              {/* Classes */}
              <div className="rounded-2xl bg-white border border-zinc-200/70 p-4 sm:p-5">
                <h3 className="atlas-font text-md font-black text-[#1A1020] mb-3">Classes</h3>
                {sections.length === 0 ? (
                  <p className="body-font text-sm text-zinc-400">Not assigned to any classes yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {sections.map((s) => (
                      <span key={s.id} className="rounded-full bg-zinc-50 border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-[#1A1020]">
                        {s.grade?.code ? `${s.grade.code} ` : ""}
                        {s.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Subjects */}
              <div className="rounded-2xl bg-white border border-zinc-200/70 p-4 sm:p-5">
                <h3 className="atlas-font text-md font-black text-[#1A1020] mb-3">Subjects</h3>
                {subjects.length === 0 ? (
                  <p className="body-font text-sm text-zinc-400">No subjects assigned yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {subjects.map((s) => (
                      <span key={s.id} className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF4FB] px-3 py-1.5 body-font text-xs font-semibold text-[#406AAF]">
                        <BookOpen size={11} /> {s.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "Timetable" && (
            <div className="rounded-2xl bg-white border border-zinc-200/70 p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="atlas-font text-md font-black text-[#1A1020]">Weekly Timetable</h3>
                <p className="body-font text-xs text-zinc-400">
                  Schedule this teacher’s lessons — they appear on each classroom’s timetable automatically.
                </p>
              </div>
              {sections.length === 0 ? (
                <p className="body-font text-sm text-zinc-400">
                  Assign this teacher to classes & subjects first (Overview tab → Academics → Teachers).
                </p>
              ) : periods.length === 0 ? (
                <p className="body-font text-sm text-zinc-400">
                  No time periods defined. Set up periods under Academics → Timetable first.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-200 border-collapse body-font text-xs">
                    <thead>
                      <tr>
                        <th className="sticky left-0 z-10 border-b border-zinc-200 bg-white px-3 py-3 text-left font-semibold text-zinc-500">
                          Period
                        </th>
                        {WEEK_DAYS.map((d) => (
                          <th key={d.value} className="border-b border-l border-zinc-100 px-3 py-3 text-left font-semibold text-zinc-500">
                            {d.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {periods.map((period) =>
                        period.isBreak ? (
                          <tr key={period.id} className="bg-amber-50/50">
                            <td className="sticky left-0 z-10 border-b border-zinc-100 bg-amber-50/50 px-3 py-2 font-semibold text-amber-700">
                              {period.label}
                              <span className="block text-[10px] font-normal text-amber-600">
                                {period.startTime}–{period.endTime}
                              </span>
                            </td>
                            <td colSpan={WEEK_DAYS.length} className="border-b border-l border-zinc-100 px-3 py-2 text-amber-600">
                              Break
                            </td>
                          </tr>
                        ) : (
                          <tr key={period.id}>
                            <td className="sticky left-0 z-10 border-b border-zinc-100 bg-white px-3 py-2 font-semibold text-[#1A1020]">
                              {period.label}
                              <span className="block text-[10px] font-normal text-zinc-400">
                                {period.startTime}–{period.endTime}
                              </span>
                            </td>
                            {WEEK_DAYS.map((d) => {
                              const entry = entryByCell.get(`${d.value}|${period.id}`);
                              return (
                                <td key={d.value} className="border-b border-l border-zinc-100 px-1.5 py-1.5 align-top">
                                  <button
                                    onClick={() => openCell(period.id, d.value)}
                                    className={`w-full rounded-lg px-2.5 py-2 text-left transition-colors ${
                                      entry
                                        ? "border border-[#CFE1F7] bg-[#EEF4FB] hover:bg-[#E3EEFB]"
                                        : "border border-dashed border-zinc-200 text-zinc-400 hover:border-zinc-300 hover:bg-zinc-50"
                                    }`}
                                  >
                                    {entry ? (
                                      <>
                                        <p className="font-semibold text-[#1A1020]">{entry.subject?.name ?? "Lesson"}</p>
                                        <p className="text-[10px] text-zinc-500">
                                          {entry.section
                                            ? `${entry.section.grade?.code ? `${entry.section.grade.code} ` : ""}${entry.section.name}`
                                            : ""}
                                          {entry.room ? ` · ${entry.room}` : ""}
                                        </p>
                                      </>
                                    ) : (
                                      <span className="text-[11px]">+ Add</span>
                                    )}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === "Assessments" && (
            <div className="rounded-2xl bg-white border border-zinc-200/70 p-0 overflow-hidden">
              <div className="px-4 sm:px-5 py-3 border-b border-zinc-100">
                <h3 className="atlas-font text-md font-black text-[#1A1020]">Assessments</h3>
                <p className="body-font text-xs text-zinc-400 mt-0.5">Exams and assignments for this teacher’s classes and subjects.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-160 body-font text-sm">
                  <thead>
                    <tr className="text-left text-zinc-400">
                      {["Assessment", "Class", "Subject", "Kind", "Date", "Status"].map((c) => (
                        <th key={c} className="px-4 py-2.5 font-medium">{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {assessments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center body-font text-sm text-zinc-400">
                          No assessments for this teacher yet.
                        </td>
                      </tr>
                    ) : (
                      assessments.map((a) => (
                        <tr key={a.id} className="border-t border-zinc-100 text-[#1A1020]">
                          <td className="px-4 py-3 font-semibold">{a.title}</td>
                          <td className="px-4 py-3 text-zinc-500">{a.className}</td>
                          <td className="px-4 py-3 text-zinc-500">{a.subject}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${a.kind === "Exam" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-[#CFE1F7] bg-[#EEF4FB] text-[#406AAF]"}`}>
                              {a.kind}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-zinc-500">{a.date || "—"}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${a.status === "PUBLISHED" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-zinc-200 bg-zinc-50 text-zinc-500"}`}>
                              {a.status === "PUBLISHED" ? "Published" : "Draft"}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* ── Timetable cell editor ─────────────────────────────────────────────── */}
      {editingCell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white border border-zinc-200/70 p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="atlas-font text-sm font-black text-[#1A1020]">
                {WEEK_DAYS.find((d) => d.value === editingCell.day)?.label} ·{" "}
                {periods.find((p) => p.id === editingCell.periodId)?.label}
              </h3>
              <button onClick={() => setEditingCell(null)} className="text-zinc-400 hover:text-zinc-600">
                <X size={15} />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="body-font text-[11px] text-zinc-500">Class *</span>
                <select
                  value={cellDraft.sectionId}
                  onChange={(e) => setCellDraft((d) => ({ ...d, sectionId: e.target.value, subjectId: "" }))}
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                >
                  <option value="">— Select class —</option>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>{sectionLabel(s)}</option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="body-font text-[11px] text-zinc-500">Subject</span>
                <select
                  value={cellDraft.subjectId}
                  onChange={(e) => setCellDraft((d) => ({ ...d, subjectId: e.target.value }))}
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                >
                  <option value="">— Select subject —</option>
                  {subjectsForDraft.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="body-font text-[11px] text-zinc-500">Room (optional)</span>
                <input
                  value={cellDraft.room}
                  onChange={(e) => setCellDraft((d) => ({ ...d, room: e.target.value }))}
                  placeholder="e.g. Lab 2"
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                />
              </label>

              {cellError && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 body-font text-xs font-semibold text-rose-700">
                  {cellError}
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                onClick={clearCell}
                disabled={cellBusy}
                className="rounded-lg border border-rose-200 px-3 py-2 body-font text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
              >
                Clear slot
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => setEditingCell(null)}
                  className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs font-semibold text-zinc-500 hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  onClick={saveCell}
                  disabled={cellBusy}
                  className="rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
                >
                  {cellBusy ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showEdit && teacher && (
        <EditTeacherDrawer
          teacher={teacher as unknown as EditableTeacher}
          onClose={() => setShowEdit(false)}
          onSuccess={(updated) => {
            setShowEdit(false);
            if (updated) {
              setTeacher((prev) =>
                prev ? { ...prev, ...(updated as Partial<ApiTeacher>) } : prev,
              );
            }
          }}
        />
      )}
    </div>
  );
}
