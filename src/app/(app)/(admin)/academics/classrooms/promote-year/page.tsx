"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRightLeft } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { ACADEMIC_YEARS } from "@/components/admin/academics/classrooms/mockData";

export default function PromoteYearPage() {
  const [fromYearId, setFromYearId] = useState(ACADEMIC_YEARS[0].id);
  const [toYearId, setToYearId] = useState(
    ACADEMIC_YEARS[1]?.id ?? ACADEMIC_YEARS[0].id,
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
        title="Promote To Next Year"
        subtitle="Clone classroom structure and move student cohorts into the next academic year."
        breadcrumbs={["Academics", "Classrooms", "Promote Year"]}
      />

      <SketchCard className="rounded-xl bg-white" title="Promotion Setup">
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="text-xs text-zinc-500">From Academic Year</label>
            <select
              value={fromYearId}
              onChange={(e) => setFromYearId(e.target.value)}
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
            <label className="text-xs text-zinc-500">To Academic Year</label>
            <select
              value={toYearId}
              onChange={(e) => setToYearId(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
            >
              {ACADEMIC_YEARS.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-600">
          This will create next-year classroom records and prepare promotion
          mappings.
        </div>

        <button className="mt-3 inline-flex items-center gap-1 rounded-md bg-[#1A1020] px-3 py-2 text-sm font-semibold text-white">
          <ArrowRightLeft size={14} /> Run Promotion
        </button>
      </SketchCard>
    </div>
  );
}
