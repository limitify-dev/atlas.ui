"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { api } from "@/lib/api";
import { getPromotions, getGrades, type Promotion, type Grade } from "@/lib/classrooms";

export default function CreateClassroomPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [promotionId, setPromotionId] = useState("");
  const [gradeId, setGradeId] = useState("");
  const [sectionName, setSectionName] = useState("");
  const [capacity, setCapacity] = useState<number | "">("");
  const [isLoadingPromotions, setIsLoadingPromotions] = useState(true);
  const [isLoadingGrades, setIsLoadingGrades] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    getPromotions().then((res) => {
      const items = res.items ?? [];
      setPromotions(items);
      if (items.length > 0) setPromotionId(items[0].id);
    }).catch(() => {}).finally(() => setIsLoadingPromotions(false));
  }, []);

  useEffect(() => {
    if (!promotionId) { setGrades([]); setGradeId(""); return; }
    setIsLoadingGrades(true);
    setGradeId("");
    getGrades(promotionId).then((res) => {
      const items = res.items ?? [];
      setGrades(items);
      if (items.length > 0) setGradeId(items[0].id);
    }).catch(() => {}).finally(() => setIsLoadingGrades(false));
  }, [promotionId]);

  const selectedGrade = grades.find((g) => g.id === gradeId);
  const previewName = useMemo(() => {
    if (!selectedGrade) return sectionName.trim() || "—";
    return sectionName.trim() ? sectionName.trim() : `${selectedGrade.name} ${sectionName}`.trim();
  }, [selectedGrade, sectionName]);

  async function handleSubmit() {
    if (!gradeId || !sectionName.trim()) {
      setErrorMsg("Grade and section name are required.");
      return;
    }
    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await api.post("/sections", {
        gradeId,
        name: sectionName.trim(),
        capacity: capacity !== "" ? Number(capacity) : undefined,
        promotionId,
      });
      setSuccessMsg("Classroom created successfully.");
      setSectionName("");
      setCapacity("");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to create classroom.");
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
        title="Create Classroom"
        subtitle="Build a classroom under a selected academic year and grade."
        breadcrumbs={["Academics", "Classrooms", "Create"]}
      />

      <SketchCard
        className="rounded-xl bg-white w-full max-w-3xl mx-auto"
        title="New Classroom"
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

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="text-xs text-zinc-500">Academic Year (Promotion)</label>
            <select
              value={promotionId}
              onChange={(e) => setPromotionId(e.target.value)}
              disabled={isLoadingPromotions}
              className="mt-1 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm disabled:opacity-60"
            >
              {isLoadingPromotions ? (
                <option>Loading...</option>
              ) : promotions.length === 0 ? (
                <option>No promotions found</option>
              ) : (
                promotions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="text-xs text-zinc-500">Grade</label>
            <select
              value={gradeId}
              onChange={(e) => setGradeId(e.target.value)}
              disabled={isLoadingGrades || grades.length === 0}
              className="mt-1 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm disabled:opacity-60"
            >
              {isLoadingGrades ? (
                <option>Loading...</option>
              ) : grades.length === 0 ? (
                <option>No grades found</option>
              ) : (
                grades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="text-xs text-zinc-500">Section Name</label>
            <input
              value={sectionName}
              onChange={(e) => setSectionName(e.target.value)}
              placeholder="e.g. A, B, MCB"
              className="mt-1 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
            />
          </div>

          <div>
            <label className="text-xs text-zinc-500">Capacity (optional)</label>
            <input
              type="number"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value === "" ? "" : parseInt(e.target.value))}
              placeholder="e.g. 40"
              className="mt-1 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
            />
          </div>
        </div>

        <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
          Preview name: <strong>{previewName}</strong>
        </div>

        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="mt-3 inline-flex items-center gap-1 rounded-md bg-[#1A1020] px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          <Plus size={14} /> {isSubmitting ? "Creating..." : "Create Classroom"}
        </button>
      </SketchCard>
    </div>
  );
}
