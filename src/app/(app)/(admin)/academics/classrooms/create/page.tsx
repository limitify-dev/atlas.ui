"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { ACADEMIC_YEARS } from "@/components/admin/academics/classrooms/mockData";

export default function CreateClassroomPage() {
  const [yearId, setYearId] = useState(ACADEMIC_YEARS[0].id);
  const [level, setLevel] = useState("Primary");
  const [grade, setGrade] = useState("P1");
  const [subType, setSubType] = useState("Section");
  const [subLabel, setSubLabel] = useState("A");
  const [customName, setCustomName] = useState("");

  const previewName = useMemo(
    () =>
      customName.trim()
        ? customName.trim()
        : `${grade.trim()} ${subLabel.trim()}`.trim(),
    [customName, grade, subLabel],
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
        title="Create Classroom"
        subtitle="Build a classroom under a selected academic year with auto-generated naming and optional override."
        breadcrumbs={["Academics", "Classrooms", "Create"]}
      />

      <SketchCard
        className="rounded-xl bg-white w-full max-w-3xl mx-auto"
        title="New Classroom"
      >
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="text-xs text-zinc-500">Academic Year</label>
            <select
              value={yearId}
              onChange={(e) => setYearId(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
            >
              {ACADEMIC_YEARS.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-zinc-500">Education Level</label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
            >
              <option>Nursery</option>
              <option>Primary</option>
              <option>Lower Secondary</option>
              <option>Upper Secondary</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-zinc-500">Grade / Class</label>
            <input
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-500">Subdivision Type</label>
            <select
              value={subType}
              onChange={(e) => setSubType(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
            >
              <option>Section</option>
              <option>Stream</option>
              <option>Combination</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-zinc-500">Subdivision Label</label>
            <input
              value={subLabel}
              onChange={(e) => setSubLabel(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-500">
              Custom Classroom Name (optional)
            </label>
            <input
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
            />
          </div>
        </div>
        <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
          Preview name: <strong>{previewName || "-"}</strong>
        </div>
        <button className="mt-3 inline-flex items-center gap-1 rounded-md bg-[#1A1020] px-3 py-2 text-sm font-semibold text-white">
          <Plus size={14} /> Create Classroom
        </button>
      </SketchCard>
    </div>
  );
}
