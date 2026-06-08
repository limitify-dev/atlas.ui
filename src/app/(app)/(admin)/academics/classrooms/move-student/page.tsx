"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRightLeft, Search } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { api } from "@/lib/api";
import { getSections, type Section } from "@/lib/classrooms";
import type { Student } from "@/lib/students";

export default function MoveStudentPage() {
  const [sections, setSections] = useState<Section[]>([]);
  const [isLoadingSections, setIsLoadingSections] = useState(true);

  const [sourceId, setSourceId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [sourceQuery, setSourceQuery] = useState("");
  const [targetQuery, setTargetQuery] = useState("");

  const [students, setStudents] = useState<Student[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [studentId, setStudentId] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    getSections()
      .then((res) => {
        const items = res.items ?? [];
        setSections(items);
        if (items.length > 0) setSourceId(items[0].id);
        if (items.length > 1) setTargetId(items[1].id);
      })
      .catch(() => {})
      .finally(() => setIsLoadingSections(false));
  }, []);

  useEffect(() => {
    if (!sourceId) { setStudents([]); setStudentId(""); return; }
    setIsLoadingStudents(true);
    api.get<{ data?: Student[] }>("/students", { sectionId: sourceId, page: 1, limit: 200 })
      .then((res) => {
        const data = (res.data as unknown as { data?: Student[] })?.data ?? (res.data as unknown as Student[]) ?? [];
        setStudents(data);
        if (data.length > 0) setStudentId(data[0].id);
        else setStudentId("");
      })
      .catch(() => setStudents([]))
      .finally(() => setIsLoadingStudents(false));
  }, [sourceId]);

  const filteredSourceSections = useMemo(
    () => sections.filter((s) => s.name.toLowerCase().includes(sourceQuery.toLowerCase())),
    [sections, sourceQuery],
  );
  const filteredTargetSections = useMemo(
    () => sections.filter((s) => s.id !== sourceId && s.name.toLowerCase().includes(targetQuery.toLowerCase())),
    [sections, sourceId, targetQuery],
  );

  async function handleMove() {
    if (!studentId || !targetId) {
      setErrorMsg("Please select a student and a target classroom.");
      return;
    }
    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await api.put(`/students/${studentId}`, { sectionId: targetId });
      setSuccessMsg("Student moved successfully.");
      // Refresh students list for source section
      const res = await api.get<{ data?: Student[] }>("/students", { sectionId: sourceId, page: 1, limit: 200 });
      const data = (res.data as unknown as { data?: Student[] })?.data ?? (res.data as unknown as Student[]) ?? [];
      setStudents(data);
      if (data.length > 0) setStudentId(data[0].id);
      else setStudentId("");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to move student.");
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
        title="Move Student"
        subtitle="Move a student between classrooms."
        breadcrumbs={["Academics", "Classrooms", "Move Student"]}
      />

      <SketchCard className="rounded-xl bg-white" title="Student Transfer">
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

        {isLoadingSections ? (
          <p className="text-sm text-zinc-400">Loading...</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="text-xs text-zinc-500">Source Classroom</label>
              <div className="relative mt-1">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  value={sourceQuery}
                  onChange={(e) => setSourceQuery(e.target.value)}
                  placeholder="Search source classroom..."
                  className="w-full rounded-md border border-zinc-200 bg-zinc-50 py-2 pl-8 pr-2 text-sm outline-none focus:border-[#406AAF] focus:bg-white"
                />
              </div>
              <select
                value={sourceId}
                onChange={(e) => {
                  setSourceId(e.target.value);
                  setSuccessMsg("");
                }}
                className="mt-2 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
              >
                {filteredSourceSections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-zinc-500">Student</label>
              <select
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                disabled={isLoadingStudents}
                className="mt-1 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm disabled:opacity-60"
              >
                {isLoadingStudents ? (
                  <option>Loading...</option>
                ) : students.length === 0 ? (
                  <option>No students</option>
                ) : (
                  students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.firstName} {s.lastName}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="text-xs text-zinc-500">Target Classroom</label>
              <div className="relative mt-1">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  value={targetQuery}
                  onChange={(e) => setTargetQuery(e.target.value)}
                  placeholder="Search target classroom..."
                  className="w-full rounded-md border border-zinc-200 bg-zinc-50 py-2 pl-8 pr-2 text-sm outline-none focus:border-[#406AAF] focus:bg-white"
                />
              </div>
              <select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="mt-2 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
              >
                {filteredTargetSections.length === 0 ? (
                  <option>No other classrooms</option>
                ) : (
                  filteredTargetSections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>
        )}

        <button
          onClick={handleMove}
          disabled={isSubmitting || isLoadingSections || students.length === 0}
          className="mt-3 inline-flex items-center gap-1 rounded-md bg-[#1A1020] px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          <ArrowRightLeft size={14} /> {isSubmitting ? "Moving..." : "Move Student"}
        </button>
      </SketchCard>
    </div>
  );
}
