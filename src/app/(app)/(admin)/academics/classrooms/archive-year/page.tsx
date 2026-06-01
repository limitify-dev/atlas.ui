"use client";

import Link from "next/link";
import { useState } from "react";
import { Archive, ArrowLeft } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { ACADEMIC_YEARS } from "@/components/admin/academics/classrooms/mockData";

export default function ArchiveYearPage() {
  const [yearId, setYearId] = useState(ACADEMIC_YEARS[0].id);

  return (
    <div className="space-y-5">
      <Link
        href="/academics/classrooms"
        className="inline-flex items-center gap-1 text-sm text-zinc-600 hover:text-zinc-900"
      >
        <ArrowLeft size={14} /> Back to Classrooms
      </Link>

      <AcademicsSectionHeader
        title="Archive Academic Year"
        subtitle="Close classroom editing for a year while preserving records and historical class names."
        breadcrumbs={["Academics", "Classrooms", "Archive Year"]}
      />

      <SketchCard className="rounded-xl bg-white" title="Year Archive">
        <div>
          <label className="text-xs text-zinc-500 m-2">Academic Year</label>
          <select
            value={yearId}
            onChange={(e) => setYearId(e.target.value)}
            className="mt-1 w-56 rounded-md border border-zinc-200 px-2 py-2 text-sm"
          >
            {ACADEMIC_YEARS.map((year) => (
              <option key={year.id} value={year.id}>
                {year.label}
                {year.archived ? " (Archived)" : ""}
              </option>
            ))}
          </select>
        </div>
        <p className="mt-3 text-sm text-zinc-600">
          This action should require confirmation and lock classroom edits for
          the selected year.
        </p>
        <button className="mt-3 inline-flex items-center gap-1 rounded-md bg-[#1A1020] px-3 py-2 text-sm font-semibold text-white">
          <Archive size={14} /> Confirm Archive
        </button>
      </SketchCard>
    </div>
  );
}
