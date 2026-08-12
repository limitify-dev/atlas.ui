"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Save, Search, UserRoundCheck } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { api } from "@/lib/api";
import { getSections, type Section } from "@/lib/classrooms";
import { getTeachers, type Teacher } from "@/lib/teachers";

export default function AssignTeacherPage() {
  const [sections, setSections] = useState<Section[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [classroomId, setClassroomId] = useState("");
  const [classroomQuery, setClassroomQuery] = useState("");
  const [teacherQuery, setTeacherQuery] = useState("");
  const [teacherId, setTeacherId] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    Promise.all([getSections(), getTeachers({ limit: 200 })])
      .then(([secRes, tchRes]) => {
        const secs = secRes.items ?? [];
        const tchs = tchRes.items ?? [];
        setSections(secs);
        setTeachers(tchs);
        if (secs.length > 0) setClassroomId(secs[0].id);
        if (tchs.length > 0) setTeacherId(tchs[0].id);
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const filteredSections = sections.filter((s) =>
    s.name.toLowerCase().includes(classroomQuery.toLowerCase()),
  );
  const filteredTeachers = teachers.filter((t) =>
    `${t.firstName} ${t.lastName}`.toLowerCase().includes(teacherQuery.toLowerCase()),
  );

  async function handleSave() {
    if (!classroomId || !teacherId) {
      setErrorMsg("Please select both a classroom and a teacher.");
      return;
    }
    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await api.put(`/sections/${classroomId}`, { teacherId });
      setSuccessMsg("Teacher assigned successfully.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save assignment.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <Link
        href="/academics/classrooms"
        className="inline-flex items-center gap-1 text-sm text-zinc-600 hover:text-zinc-900"
      >
        <ArrowLeft size={14} /> Back to Classrooms
      </Link>

      <AcademicsSectionHeader
        title="Assign Teacher"
        subtitle="Choose a classroom and assign or reassign the class teacher."
        breadcrumbs={["Academics", "Classrooms", "Assign Teacher"]}
      />

      <SketchCard
        className="rounded-xl bg-white w-full max-w-3xl mx-auto"
        title="Teacher Assignment"
      >
        {successMsg && (
          <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            {successMsg}
          </div>
        )}
        {errorMsg && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {errorMsg}
          </div>
        )}

        {isLoading ? (
          <p className="text-sm text-zinc-400">Loading...</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="text-xs text-zinc-500">Classroom</label>
              <div className="relative mt-1">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  value={classroomQuery}
                  onChange={(e) => setClassroomQuery(e.target.value)}
                  placeholder="Search classroom..."
                  className="w-full rounded-md border border-zinc-200 bg-zinc-50 py-2 pl-8 pr-2 text-sm outline-none focus:border-[#406AAF] focus:bg-white"
                />
              </div>
              <select
                value={classroomId}
                onChange={(e) => setClassroomId(e.target.value)}
                className="mt-2 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
              >
                {filteredSections.length === 0 ? (
                  <option>No classrooms found</option>
                ) : (
                  filteredSections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="text-xs text-zinc-500">Teacher</label>
              <div className="relative mt-1">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  value={teacherQuery}
                  onChange={(e) => setTeacherQuery(e.target.value)}
                  placeholder="Search teacher by name..."
                  className="w-full rounded-md border border-zinc-200 bg-zinc-50 py-2 pl-8 pr-2 text-sm outline-none focus:border-[#406AAF] focus:bg-white"
                />
              </div>
              <select
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
                className="mt-2 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
              >
                {filteredTeachers.length === 0 ? (
                  <option>No teachers found</option>
                ) : (
                  filteredTeachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.firstName} {t.lastName}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>
        )}

        <button
          onClick={handleSave}
          disabled={isSubmitting || isLoading}
          className="mt-3 inline-flex items-center gap-1 rounded-md bg-[#1A1020] px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          <Save size={14} /> {isSubmitting ? "Saving..." : "Save Assignment"}
        </button>

        <div className="mt-4 inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
          <UserRoundCheck size={13} /> Existing teacher changes are tracked per classroom.
        </div>
      </SketchCard>
    </div>
  );
}
