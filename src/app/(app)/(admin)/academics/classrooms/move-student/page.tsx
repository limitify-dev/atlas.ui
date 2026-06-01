"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRightLeft, Search } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import {
  ACADEMIC_YEARS,
  CLASSROOMS,
  STUDENTS,
} from "@/components/admin/academics/classrooms/mockData";

export default function MoveStudentPage() {
  const [yearId, setYearId] = useState(ACADEMIC_YEARS[0].id);
  const yearClassrooms = CLASSROOMS.filter((room) => room.yearId === yearId);
  const [sourceId, setSourceId] = useState(
    yearClassrooms[0]?.id ?? CLASSROOMS[0].id,
  );
  const [targetId, setTargetId] = useState(
    yearClassrooms[1]?.id ?? yearClassrooms[0]?.id ?? CLASSROOMS[0].id,
  );
  const [studentId, setStudentId] = useState(STUDENTS[0].id);
  const [sourceQuery, setSourceQuery] = useState("");
  const [targetQuery, setTargetQuery] = useState("");

  const sourceStudents = useMemo(
    () => STUDENTS.filter((s) => s.classroomId === sourceId),
    [sourceId],
  );
  const filteredSourceClassrooms = yearClassrooms.filter((room) =>
    room.name.toLowerCase().includes(sourceQuery.toLowerCase()),
  );
  const filteredTargetClassrooms = yearClassrooms.filter(
    (room) =>
      room.id !== sourceId &&
      room.name.toLowerCase().includes(targetQuery.toLowerCase()),
  );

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
        subtitle="Move a student between classrooms within the same academic year."
        breadcrumbs={["Academics", "Classrooms", "Move Student"]}
      />

      <SketchCard className="rounded-xl bg-white" title="Student Transfer">
        <div className="mb-3">
          <label className="text-xs text-zinc-500 m-2">Academic Year</label>
          <select
            value={yearId}
            onChange={(e) => {
              const nextYearId = e.target.value;
              setYearId(nextYearId);
              const nextYearClassrooms = CLASSROOMS.filter(
                (room) => room.yearId === nextYearId,
              );
              const nextSourceId = nextYearClassrooms[0]?.id ?? sourceId;
              const nextTargetId =
                nextYearClassrooms.find((room) => room.id !== nextSourceId)
                  ?.id ?? nextSourceId;
              setSourceId(nextSourceId);
              setTargetId(nextTargetId);
            }}
            className="mt-1 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm md:w-72"
          >
            {ACADEMIC_YEARS.map((year) => (
              <option key={year.id} value={year.id}>
                {year.label}
                {year.archived ? " (Archived)" : ""}
              </option>
            ))}
          </select>
        </div>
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
              onChange={(e) => setSourceId(e.target.value)}
              className="mt-2 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
            >
              {filteredSourceClassrooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-zinc-500">Student</label>
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
            >
              {sourceStudents.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name}
                </option>
              ))}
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
              {filteredTargetClassrooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button className="mt-3 inline-flex items-center gap-1 rounded-md bg-[#1A1020] px-3 py-2 text-sm font-semibold text-white">
          <ArrowRightLeft size={14} /> Move Student
        </button>
      </SketchCard>
    </div>
  );
}
