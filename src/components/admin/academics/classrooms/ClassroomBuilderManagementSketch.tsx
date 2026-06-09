"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, Plus, UserRoundCheck } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { useClassrooms } from "@/hooks/useClassrooms";

// Education level display order matching mockData structure
const LEVEL_ORDER = ["NURSERY", "PRIMARY", "ORDINARY", "ADVANCED"] as const;
const LEVEL_LABELS: Record<string, string> = {
  NURSERY: "Nursery",
  PRIMARY: "Primary",
  ORDINARY: "Lower Secondary",
  ADVANCED: "Upper Secondary",
};

export default function ClassroomBuilderManagementSketch() {
  const router = useRouter();
  const { grades, sections, isLoading } = useClassrooms();

  // Group grades by educationLevel, then group sections by grade
  const groupedByLevel = useMemo(() => {
    const gradeList = grades?.items ?? [];
    const sectionList = sections?.items ?? [];

    return LEVEL_ORDER
      .map((levelKey) => {
        const levelGrades = gradeList
          .filter((g) => (g as any).educationLevel === levelKey || (g as any).schoolLevel === levelKey)
          .sort((a, b) => (a as any).level - (b as any).level);

        const gradeGroups = levelGrades.map((grade) => ({
          grade,
          sections: sectionList.filter((s) => s.gradeId === grade.id),
        })).filter((g) => g.sections.length > 0);

        return { levelKey, label: LEVEL_LABELS[levelKey], gradeGroups };
      })
      .filter((l) => l.gradeGroups.length > 0);
  }, [grades, sections]);

  const totalSections = sections?.items?.length ?? 0;
  const totalGrades = grades?.items?.length ?? 0;

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Classroom Builder & Management"
        subtitle="Manage classrooms grouped by education level. Create grades and sections, assign teachers."
        breadcrumbs={["Academics", "Classrooms"]}
      />

      <section className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="grid items-start gap-3 sm:grid-cols-2">
          <SketchCard className="rounded-xl bg-white p-4">
            <p className="body-font text-xs text-zinc-400">Grades</p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
              {isLoading ? "—" : totalGrades}
            </p>
          </SketchCard>
          <SketchCard className="rounded-xl bg-white p-4">
            <p className="body-font text-xs text-zinc-400">Classrooms</p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
              {isLoading ? "—" : totalSections}
            </p>
          </SketchCard>
        </div>

        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Quick Actions</p>
          <div className="mt-2 grid gap-2">
            <Link
              href="/academics/classrooms/create"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50"
            >
              <Plus size={12} /> Create Classroom
            </Link>
            <Link
              href="/academics/classrooms/assign-teacher"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50"
            >
              <UserRoundCheck size={12} /> Assign Teacher
            </Link>
            <Link
              href="/academics/classrooms/move-student"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50"
            >
              <ArrowRightLeft size={12} /> Move Students
            </Link>
          </div>
        </SketchCard>
      </section>

      <section>
        <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
              Classroom Directory
            </h3>
            <p className="body-font text-xs text-zinc-400">
              {isLoading ? "Loading…" : `${totalSections} classroom${totalSections !== 1 ? "s" : ""} across ${totalGrades} grade${totalGrades !== 1 ? "s" : ""}`}
            </p>
          </div>

          {isLoading && (
            <p className="py-8 text-center body-font text-sm text-zinc-400">Loading classrooms…</p>
          )}

          {!isLoading && totalSections === 0 && (
            <div className="py-12 text-center">
              <p className="body-font text-sm text-zinc-400">No classrooms yet.</p>
              <Link
                href="/academics/classrooms/create"
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white"
              >
                <Plus size={13} /> Create your first classroom
              </Link>
            </div>
          )}

          {!isLoading && totalSections > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] body-font text-sm text-left">
                <thead>
                  <tr className="text-left text-zinc-400">
                    <th className="px-4 py-3 font-medium">Classroom</th>
                    <th className="px-4 py-3 font-medium">Grade</th>
                    <th className="px-4 py-3 font-medium">Teacher</th>
                    <th className="px-4 py-3 font-medium">Students</th>
                  </tr>
                </thead>
                {groupedByLevel.map(({ levelKey, label, gradeGroups }) => (
                  <tbody key={levelKey}>
                    {/* Education level header */}
                    <tr className="border-t border-zinc-100 bg-zinc-50/70">
                      <td
                        colSpan={4}
                        className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-500"
                      >
                        {label}
                      </td>
                    </tr>
                    {gradeGroups.map(({ grade, sections: gradeSections }) =>
                      gradeSections.map((section) => (
                        <tr
                          key={section.id}
                          onClick={() => router.push(`/academics/classrooms/${section.id}`)}
                          className="cursor-pointer border-t border-zinc-100 text-[#1A1020] hover:bg-zinc-50 transition-colors"
                        >
                          <td className="px-4 py-3 font-semibold">
                            {(grade as any).code || grade.name} {section.name}
                          </td>
                          <td className="px-4 py-3 text-zinc-500">{grade.name}</td>
                          <td className="px-4 py-3 text-zinc-500">
                            {(section as any).teacherName || "—"}
                          </td>
                          <td className="px-4 py-3 text-zinc-500">
                            {(section as any).studentCount ?? (section as any)._count?.students ?? 0}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                ))}
              </table>
            </div>
          )}
        </SketchCard>
      </section>
    </div>
  );
}
