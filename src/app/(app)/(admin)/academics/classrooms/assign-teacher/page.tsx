"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Save, Search, UserRoundCheck } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { CLASSROOMS } from "@/components/admin/academics/classrooms/mockData";

export default function AssignTeacherPage() {
  const [classroomId, setClassroomId] = useState(CLASSROOMS[0].id);
  const [classroomQuery, setClassroomQuery] = useState("");
  const [teacherName, setTeacherName] = useState("");
  const filteredClassrooms = CLASSROOMS.filter((room) =>
    room.name.toLowerCase().includes(classroomQuery.toLowerCase()),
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
        title="Assign Teacher"
        subtitle="Choose a classroom and assign or reassign the class teacher."
        breadcrumbs={["Academics", "Classrooms", "Assign Teacher"]}
      />

      <SketchCard
        className="rounded-xl bg-white w-full max-w-3xl mx-auto"
        title="Teacher Assignment"
      >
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
              {filteredClassrooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-zinc-500">Teacher Name</label>
            <div className="relative mt-1">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
              />
              <input
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                placeholder="Search teacher by name..."
                className="w-full rounded-md border border-zinc-200 bg-zinc-50 py-2 pl-8 pr-2 text-sm outline-none focus:border-[#406AAF] focus:bg-white"
              />
            </div>
          </div>
        </div>
        <button className="mt-3 inline-flex items-center gap-1 rounded-md bg-[#1A1020] px-3 py-2 text-sm font-semibold text-white">
          <Save size={14} /> Save Assignment
        </button>
        <div className="mt-4 inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
          <UserRoundCheck size={13} /> Existing teacher changes are tracked per
          classroom.
        </div>
      </SketchCard>
    </div>
  );
}
