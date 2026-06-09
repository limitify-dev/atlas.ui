"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, ArrowRightLeft, Plus, UserRoundCheck } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { useClassrooms } from "@/hooks/useClassrooms";

export default function ClassroomBuilderManagementSketch() {
  const router = useRouter();
  const [promotionMode, setPromotionMode] = useState(false);
  const [selectedPromotionId, setSelectedPromotionId] = useState<string>("");
  const { promotions, grades, sections, isLoading } = useClassrooms(selectedPromotionId || undefined);

  // Once promotions load, auto-select the first (non-archived) one
  useEffect(() => {
    if (!selectedPromotionId && promotions?.items?.length) {
      const active = promotions.items.find((p) => !p.archived) ?? promotions.items[0];
      setSelectedPromotionId(active.id);
    }
  }, [promotions, selectedPromotionId]);

  // Filter grades for selected promotion
  const selectedGrades = useMemo(() => {
    if (!grades?.items) return [];
    return grades.items.filter((g) => g.promotionId === selectedPromotionId);
  }, [grades, selectedPromotionId]);

  // Filter sections for selected grades
  const selectedSections = useMemo(() => {
    if (!sections?.items || !selectedGrades.length) return [];
    const gradeIds = selectedGrades.map((g) => g.id);
    return sections.items.filter((s) => gradeIds.includes(s.gradeId));
  }, [sections, selectedGrades]);

  // Group sections by grade
  const groupedByGrade = useMemo(() => {
    return selectedGrades.map((grade) => ({
      grade: grade.name,
      sections: selectedSections.filter((s) => s.gradeId === grade.id),
    })).filter((group) => group.sections.length > 0);
  }, [selectedGrades, selectedSections]);

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Classroom Builder & Management"
        subtitle="Start from the classroom list, then open focused screens for create, assign, move, or archive workflows."
        breadcrumbs={["Academics", "Classrooms"]}
      />

      <section className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-3">
          <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <SketchCard className="rounded-xl bg-white p-4">
              <p className="body-font text-xs text-zinc-400">Education Levels</p>
              <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
                {isLoading ? "—" : selectedGrades.length}
              </p>
            </SketchCard>
            <SketchCard className="rounded-xl bg-white p-4">
              <p className="body-font text-xs text-zinc-400">Classrooms</p>
              <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
                {isLoading ? "—" : selectedSections.length}
              </p>
            </SketchCard>
            <SketchCard className="rounded-xl bg-white p-4">
              <p className="body-font text-xs text-zinc-400">Academic Year</p>
              <select
                value={selectedPromotionId || ""}
                onChange={(e) => setSelectedPromotionId(e.target.value)}
                className="mt-2 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm text-zinc-700 outline-none focus:border-[#406AAF]"
                disabled={isLoading}
              >
                <option value="">Select Year</option>
                {promotions?.items?.map((promotion) => (
                  <option key={promotion.id} value={promotion.id}>
                    {promotion.name}
                    {promotion.archived ? " (Archived)" : ""}
                  </option>
                ))}
              </select>
            </SketchCard>
          </div>

          <SketchCard className="rounded-xl bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-wide text-zinc-700">
                  End-of-Term Promotion
                </p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span
                    className={`inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      promotionMode
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-zinc-200 text-zinc-600"
                    }`}
                  >
                    {promotionMode ? "Enabled" : "Disabled"}
                  </span>
                  <p className="text-[11px] text-zinc-500">Use only at term end.</p>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-700">
                <input
                  type="checkbox"
                  checked={promotionMode}
                  onChange={(e) => setPromotionMode(e.target.checked)}
                  className="h-4 w-4 accent-[#406AAF]"
                />
                Promotion Mode
              </label>
            </div>
          </SketchCard>
        </div>

        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Quick Actions</p>
          <div className="mt-2 grid gap-2">
            <Link
              href="/academics/classrooms/create"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50"
            >
              <Plus size={12} />
              Create Class
            </Link>
            <Link
              href="/academics/classrooms/assign-teacher"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50"
            >
              <UserRoundCheck size={12} />
              Assign Teacher
            </Link>
            <Link
              href="/academics/classrooms/move-student"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50"
            >
              <ArrowRightLeft size={12} />
              Move Students
            </Link>
            <Link
              href="/academics/classrooms/archive-year"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50"
            >
              <Archive size={12} />
              Archive
            </Link>
            {promotionMode ? (
              <Link
                href="/academics/classrooms/promote-year"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                <ArrowRightLeft size={12} />
                Promote To Next Year
              </Link>
            ) : null}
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
              {selectedSections.length} classrooms
            </p>
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50/60 px-3 py-2">
            <span className="body-font text-xs text-zinc-500">
              Click <span className="font-semibold text-zinc-700">View</span> to
              open classroom details.
            </span>
            <div className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs text-zinc-600">
              Year: {promotions?.items?.find(p => p.id === selectedPromotionId)?.name || "—"}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-190 body-font text-sm text-left">
              <thead>
                <tr className="text-left text-zinc-400">
                  <th className="px-4 py-3 font-medium">Classroom</th>
                  <th className="px-4 py-3 font-medium">Teacher</th>
                  <th className="px-4 py-3 font-medium">Students</th>
                </tr>
              </thead>
              {groupedByGrade.map((group) => (
                <tbody key={group.grade}>
                  <tr
                    key={`${group.grade}-header`}
                    className="border-t border-zinc-100 bg-zinc-50/70"
                  >
                    <td
                      colSpan={3}
                      className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-500"
                    >
                      {group.grade}
                    </td>
                  </tr>
                  {group.sections.map((section) => (
                    <tr
                      key={section.id}
                      onClick={() =>
                        router.push(`/academics/classrooms/${section.id}`)
                      }
                      className="cursor-pointer border-t border-zinc-100 text-[#1A1020] hover:bg-zinc-50 transition-colors"
                    >
                      <td className="px-4 py-3 font-semibold">
                        {section.name}
                      </td>
                      <td className="px-4 py-3 text-zinc-500">
                        {section.teacherName || "—"}
                      </td>
                      <td className="px-4 py-3 text-zinc-500">
                        {section.studentCount || 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        </SketchCard>
      </section>
    </div>
  );
}
