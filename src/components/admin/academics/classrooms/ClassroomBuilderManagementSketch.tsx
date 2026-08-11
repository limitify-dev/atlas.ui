"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, BookOpen, ChevronDown, ChevronRight, Plus, Users, X } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { useClassrooms } from "@/hooks/useClassrooms";
import { api } from "@/lib/api";

const LEVEL_ORDER = ["NURSERY", "PRIMARY", "ORDINARY", "ADVANCED"] as const;
const LEVEL_LABELS: Record<string, string> = {
  NURSERY: "Nursery",
  PRIMARY: "Primary",
  ORDINARY: "Lower Secondary",
  ADVANCED: "Upper Secondary",
};

type ApiPromotion = {
  id: string;
  name: string;
  entryYear: number;
  isActive: boolean;
  _count: { sections: number; students: number };
};

export default function ClassroomBuilderManagementSketch() {
  const router = useRouter();
  const { grades, sections, isLoading } = useClassrooms();

  const [promotions, setPromotions] = useState<ApiPromotion[]>([]);
  const [selectedPromotionId, setSelectedPromotionId] = useState<string>("");

  useEffect(() => {
    api.get<ApiPromotion[]>("/promotions")
      .then((res) => {
        const list: ApiPromotion[] = (res as any).data ?? [];
        setPromotions(list);
        // Default to the active promotion if one exists
        const active = list.find((p) => p.isActive);
        if (active) setSelectedPromotionId(active.id);
      })
      .catch(() => {});
  }, []);

  const selectedPromotion = promotions.find((p) => p.id === selectedPromotionId) ?? null;

  const groupedByLevel = useMemo(() => {
    const gradeList = grades?.items ?? [];
    const sectionList = sections?.items ?? [];

    // When a promotion is selected, filter to only sections assigned to it
    const filteredSections = selectedPromotionId
      ? sectionList.filter((s) => (s as any).promotion?.id === selectedPromotionId || (s as any).promotionId === selectedPromotionId)
      : sectionList;

    return LEVEL_ORDER
      .map((levelKey) => {
        const levelGrades = gradeList
          .filter((g) => (g as any).educationLevel === levelKey || (g as any).schoolLevel === levelKey)
          .sort((a, b) => (a as any).level - (b as any).level);

        const gradeGroups = levelGrades.map((grade) => ({
          grade,
          sections: filteredSections.filter((s) => s.gradeId === grade.id),
        })).filter((g) => g.sections.length > 0);

        return { levelKey, label: LEVEL_LABELS[levelKey], gradeGroups };
      })
      .filter((l) => l.gradeGroups.length > 0);
  }, [grades, sections, selectedPromotionId]);

  const allSections = sections?.items ?? [];
  const visibleSections = groupedByLevel.flatMap((l) => l.gradeGroups.flatMap((g) => g.sections));
  const totalGrades = grades?.items?.length ?? 0;

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Classroom Builder & Management"
        subtitle="Manage classrooms grouped by education level. Create grades and sections, assign teachers."
        breadcrumbs={["Academics", "Classrooms"]}
      />

      {/* Stats + Quick Actions */}
      <section className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="grid items-start gap-3 sm:grid-cols-2">
          <SketchCard className="rounded-xl bg-white p-4">
            <p className="body-font text-xs text-zinc-400">Grades</p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
              {isLoading ? "—" : totalGrades}
            </p>
          </SketchCard>
          <SketchCard className="rounded-xl bg-white p-4">
            <p className="body-font text-xs text-zinc-400">
              {selectedPromotion ? `Classrooms in ${selectedPromotion.name}` : "Classrooms"}
            </p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
              {isLoading ? "—" : selectedPromotionId ? visibleSections.length : allSections.length}
            </p>
            {selectedPromotion && (
              <p className="body-font text-[10px] text-zinc-400 mt-0.5">
                {selectedPromotion._count.students} students in cohort
              </p>
            )}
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
              href="/academics/classrooms/move-student"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50"
            >
              <ArrowRightLeft size={12} /> Move Students
            </Link>
          </div>
        </SketchCard>
      </section>

      {/* Directory */}
      <section>
        <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
          {/* Header row with year selector */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
              Classroom Directory
            </h3>

            <div className="flex flex-wrap items-center gap-2">
              {/* Academic year selector */}
              {promotions.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <BookOpen size={13} className="text-zinc-400 shrink-0" />
                  <div className="relative">
                    <select
                      value={selectedPromotionId}
                      onChange={(e) => setSelectedPromotionId(e.target.value)}
                      className="appearance-none rounded-lg border border-zinc-200 bg-white pl-3 pr-7 py-1.5 body-font text-xs font-semibold text-[#1A1020] outline-none focus:border-[#406AAF] cursor-pointer"
                    >
                      <option value="">All Years</option>
                      {promotions.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}{p.isActive ? " (Active)" : ""}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={11} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400" />
                  </div>
                  {selectedPromotionId && (
                    <button
                      onClick={() => setSelectedPromotionId("")}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-zinc-200 text-zinc-400 hover:bg-zinc-50"
                    >
                      <X size={10} />
                    </button>
                  )}
                </div>
              )}

              <p className="body-font text-xs text-zinc-400">
                {isLoading
                  ? "Loading…"
                  : selectedPromotionId
                  ? `${visibleSections.length} classroom${visibleSections.length !== 1 ? "s" : ""} in cohort`
                  : `${allSections.length} classroom${allSections.length !== 1 ? "s" : ""} across ${totalGrades} grade${totalGrades !== 1 ? "s" : ""}`}
              </p>
            </div>
          </div>

          {/* Active cohort banner */}
          {selectedPromotion && (
            <div className="mb-4 flex items-center gap-3 rounded-xl bg-[#EEF4FB] px-4 py-3">
              <BookOpen size={14} className="text-[#406AAF] shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="body-font text-xs font-semibold text-[#1A1020]">{selectedPromotion.name}</p>
                <p className="body-font text-[10px] text-zinc-500">
                  Entry {selectedPromotion.entryYear} · {selectedPromotion._count.sections} classrooms · {selectedPromotion._count.students} students
                </p>
              </div>
              {selectedPromotion.isActive && (
                <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 body-font text-[10px] font-semibold text-emerald-700">
                  Active
                </span>
              )}
            </div>
          )}

          {isLoading && (
            <p className="py-8 text-center body-font text-sm text-zinc-400">Loading classrooms…</p>
          )}

          {!isLoading && visibleSections.length === 0 && allSections.length === 0 && (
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

          {!isLoading && visibleSections.length === 0 && allSections.length > 0 && selectedPromotionId && (
            <div className="py-10 text-center">
              <Users size={20} className="text-zinc-300 mx-auto mb-2" />
              <p className="body-font text-sm text-zinc-400">No classrooms assigned to this academic year.</p>
              <p className="body-font text-xs text-zinc-400 mt-1">Go to Academic Calendar → Academic Years to assign classrooms.</p>
            </div>
          )}

          {!isLoading && visibleSections.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] body-font text-sm text-left">
                <thead>
                  <tr className="text-left text-zinc-400">
                    <th className="px-4 py-3 font-medium">Classroom</th>
                    <th className="px-4 py-3 font-medium">Grade</th>
                    <th className="px-4 py-3 font-medium">Class Teacher</th>
                    <th className="px-4 py-3 font-medium">Students</th>
                    {!selectedPromotionId && (
                      <th className="px-4 py-3 font-medium">Academic Year</th>
                    )}
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                {groupedByLevel.map(({ levelKey, label, gradeGroups }) => (
                  <tbody key={levelKey}>
                    <tr className="border-t border-zinc-100 bg-zinc-50/70">
                      <td
                        colSpan={selectedPromotionId ? 5 : 6}
                        className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-500"
                      >
                        {label}
                      </td>
                    </tr>
                    {gradeGroups.map(({ grade, sections: gradeSections }) =>
                      gradeSections.map((section) => {
                        const sectionPromotion = (section as any).promotion as { id: string; name: string } | null | undefined;
                        const destination = selectedPromotionId
                          ? `/academics/classrooms/${section.id}?promotionId=${selectedPromotionId}`
                          : `/academics/classrooms/${section.id}`;
                        return (
                          <tr
                            key={section.id}
                            onClick={() => router.push(destination)}
                            className="cursor-pointer border-t border-zinc-100 text-[#1A1020] hover:bg-zinc-50 transition-colors group"
                          >
                            <td className="px-4 py-3 font-semibold">
                              {(grade as any).code || grade.name} {section.name}
                            </td>
                            <td className="px-4 py-3 text-zinc-500">{grade.name}</td>
                            <td className="px-4 py-3 text-zinc-500">
                              {(() => {
                                const ct = (section as any).classes?.[0]?.teacher;
                                return ct ? `${ct.firstName} ${ct.lastName}`.trim() : "—";
                              })()}
                            </td>
                            <td className="px-4 py-3 text-zinc-500">
                              {(section as any).studentCount ?? (section as any)._count?.students ?? 0}
                            </td>
                            {!selectedPromotionId && (
                              <td className="px-4 py-3">
                                {sectionPromotion ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4FB] px-2 py-0.5 body-font text-[10px] font-semibold text-[#406AAF]">
                                    <BookOpen size={9} /> {sectionPromotion.name}
                                  </span>
                                ) : (
                                  <span className="body-font text-xs text-zinc-300">—</span>
                                )}
                              </td>
                            )}
                            <td className="px-4 py-3 text-right">
                              <span className="inline-flex items-center gap-1 body-font text-xs font-semibold text-[#406AAF] group-hover:text-[#1A1020] transition-colors">
                                View students
                                <ChevronRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                              </span>
                            </td>
                          </tr>
                        );
                      })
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
