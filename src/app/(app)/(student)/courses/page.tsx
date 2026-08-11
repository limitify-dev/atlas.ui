"use client";

import React, { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { BookOpen, CalendarDays, Clock3, GraduationCap, Users } from "lucide-react";

type ClassroomCourse = {
  subjectId: string;
  name: string;
  code?: string | null;
  teachers?: Array<{
    id: string;
    name: string;
    specialization?: string | null;
  }>;
};

type ClassroomEntry = {
  studentName?: string;
  grade?: { name?: string | null } | null;
  section?: { name?: string | null } | null;
  classTeacher?: { name?: string | null } | null;
  courses?: ClassroomCourse[];
};

type PerformanceEntry = {
  studentName?: string;
  overallAverage?: number | null;
  gradedSubjects?: number;
  subjects?: Array<{ name?: string | null; percentage?: number | null }>;
};

type AcademicItem = {
  id?: string;
  title?: string;
  subject?: string;
  dueDate?: string;
  examDate?: string;
  date?: string;
  teacherName?: string;
  startTime?: string;
  endTime?: string | null;
  location?: string | null;
  durationMinutes?: number | null;
  studentName?: string | null;
  source?: string | null;
};

export default function Courses() {
  const [classroom, setClassroom] = useState<ClassroomEntry | null>(null);
  const [performance, setPerformance] = useState<PerformanceEntry | null>(null);
  const [exams, setExams] = useState<AcademicItem[]>([]);
  const [assignments, setAssignments] = useState<AcademicItem[]>([]);
  const [consultations, setConsultations] = useState<AcademicItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const [classroomRes, performanceRes, examsRes, assignmentsRes, consultationRes] =
          await Promise.all([
            api.get<ClassroomEntry[]>("/parents/my-classroom"),
            api.get<PerformanceEntry[]>("/parents/performance"),
            api.get<AcademicItem[]>("/parents/exam-schedule", { limit: 5 }),
            api.get<AcademicItem[]>("/parents/assignments", { limit: 5 }),
            api.get<{ items?: AcademicItem[] }>("/parents/consultation-slots", { limit: 5 }),
          ]);

        if (!active) return;

        const firstClassroom = Array.isArray(classroomRes.data) ? classroomRes.data[0] ?? null : null;
        const firstPerformance = Array.isArray(performanceRes.data) ? performanceRes.data[0] ?? null : null;
        const consultationItems = Array.isArray(consultationRes.data?.items)
          ? consultationRes.data.items
          : [];

        setClassroom(firstClassroom);
        setPerformance(firstPerformance);
        setExams(Array.isArray(examsRes.data) ? examsRes.data : []);
        setAssignments(Array.isArray(assignmentsRes.data) ? assignmentsRes.data : []);
        setConsultations(consultationItems);
      } catch {
        setClassroom(null);
        setPerformance(null);
        setExams([]);
        setAssignments([]);
        setConsultations([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, []);

  const averageLabel = useMemo(() => {
    if (performance?.overallAverage == null) return "Not available";
    return `${Math.round(performance.overallAverage)}%`;
  }, [performance]);

  const rankedConsultations = useMemo(() => {
    const performanceValue = performance?.overallAverage ?? null;

    return [...consultations]
      .map((slot, index) => ({
        ...slot,
        priorityTier: performanceValue == null ? 2 : performanceValue < 50 ? 0 : performanceValue < 70 ? 1 : 2,
        priorityLabel:
          performanceValue == null
            ? "Standard"
            : performanceValue < 50
              ? "Urgent"
              : performanceValue < 70
                ? "Watch"
                : "Monitor",
        sortIndex: index,
      }))
      .sort((a, b) => {
        if (a.priorityTier !== b.priorityTier) return a.priorityTier - b.priorityTier;
        const aKey = `${a.date ?? ""}${a.startTime ?? ""}${a.teacherName ?? ""}`;
        const bKey = `${b.date ?? ""}${b.startTime ?? ""}${b.teacherName ?? ""}`;
        return aKey.localeCompare(bKey) || a.sortIndex - b.sortIndex;
      });
  }, [consultations, performance]);

  return (
    <div className="min-h-screen bg-slate-50 p-6 text-slate-900">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-600">Student Academics</p>
              <h1 className="text-2xl font-semibold">Academics overview</h1>
              <p className="mt-1 text-sm text-slate-500">
                {classroom?.studentName ?? "Your current classroom"}
              </p>
            </div>
            <div className="rounded-2xl bg-sky-50 px-4 py-3 text-right">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Current average</p>
              <p className="text-2xl font-semibold text-sky-700">{averageLabel}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-center gap-2 text-sky-600">
              <GraduationCap size={18} />
              <span className="text-sm font-semibold">Classroom</span>
            </div>
            <p className="text-lg font-semibold">{classroom?.grade?.name ?? "—"}</p>
            <p className="text-sm text-slate-500">{classroom?.section?.name ?? "No section"}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-center gap-2 text-amber-600">
              <CalendarDays size={18} />
              <span className="text-sm font-semibold">Exams</span>
            </div>
            <p className="text-lg font-semibold">{exams.length}</p>
            <p className="text-sm text-slate-500">Upcoming exams</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-center gap-2 text-emerald-600">
              <BookOpen size={18} />
              <span className="text-sm font-semibold">Assignments</span>
            </div>
            <p className="text-lg font-semibold">{assignments.length}</p>
            <p className="text-sm text-slate-500">Open tasks</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-center gap-2 text-violet-600">
              <Clock3 size={18} />
              <span className="text-sm font-semibold">Consultations</span>
            </div>
            <p className="text-lg font-semibold">{rankedConsultations.length}</p>
            <p className="text-sm text-slate-500">Scheduled slots</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Users size={18} className="text-sky-600" />
              <h2 className="text-lg font-semibold">Courses & teachers</h2>
            </div>
            {loading ? (
              <p className="text-sm text-slate-500">Loading classroom data…</p>
            ) : !classroom?.courses?.length ? (
              <p className="text-sm text-slate-500">No course information is available yet.</p>
            ) : (
              <div className="space-y-4">
                {classroom.courses.map((course) => (
                  <div key={course.subjectId} className="rounded-2xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold">{course.name}</p>
                        {course.code ? <p className="text-sm text-slate-500">{course.code}</p> : null}
                      </div>
                      <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                        {course.teachers?.length ? `${course.teachers.length} teacher${course.teachers.length > 1 ? "s" : ""}` : "No teacher"}
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(course.teachers ?? []).map((teacher) => (
                        <span key={teacher.id} className="rounded-full bg-sky-50 px-3 py-1 text-sm text-sky-700">
                          {teacher.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold">Upcoming work</h2>
              <div className="space-y-3">
                {exams.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-amber-100 bg-amber-50 p-3">
                    <p className="font-semibold text-amber-700">{item.title}</p>
                    <p className="text-sm text-slate-600">{item.subject}</p>
                  </div>
                ))}
                {assignments.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-emerald-100 bg-emerald-50 p-3">
                    <p className="font-semibold text-emerald-700">{item.title}</p>
                    <p className="text-sm text-slate-600">{item.subject}</p>
                  </div>
                ))}
                {!exams.length && !assignments.length && !loading ? (
                  <p className="text-sm text-slate-500">No upcoming work fetched yet.</p>
                ) : null}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Academic consultation queue</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Low averages appear first in the queue. Staff set the consultation day, time, and session duration.
                  </p>
                </div>
                <div className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-sky-700">
                  {performance?.overallAverage == null ? "Pending" : `${Math.round(performance.overallAverage)}%`}
                </div>
              </div>
              <div className="space-y-3">
                {rankedConsultations.map((slot) => (
                  <div key={slot.id} className="rounded-2xl border border-slate-200 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold">{slot.teacherName ?? "Teacher"}</p>
                        <p className="text-sm text-slate-600">{slot.subject ?? "Consultation"}</p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                        {slot.priorityLabel}
                      </span>
                    </div>
                    <div className="mt-2 space-y-1 text-sm text-slate-500">
                      <p>
                        {slot.date ? new Date(slot.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "Staff-set day"}
                        {slot.startTime ? ` • ${slot.startTime}${slot.endTime ? `–${slot.endTime}` : ""}` : " • Staff-set time"}
                      </p>
                      <p>
                        {slot.location ?? "Teacher-provided location"}
                        {slot.durationMinutes ? ` • ${slot.durationMinutes} min` : " • Staff-defined duration"}
                      </p>
                      {slot.studentName ? <p>Student: {slot.studentName}</p> : null}
                    </div>
                  </div>
                ))}
                {!rankedConsultations.length && !loading ? (
                  <p className="text-sm text-slate-500">No consultation slots available right now.</p>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
