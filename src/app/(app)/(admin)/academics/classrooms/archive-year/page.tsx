"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Archive, ArrowLeft } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { api } from "@/lib/api";
import { getPromotions, type Promotion } from "@/lib/classrooms";

export default function ArchiveYearPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [yearId, setYearId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    getPromotions()
      .then((res) => {
        const items = res.items ?? [];
        setPromotions(items);
        if (items.length > 0) setYearId(items[0].id);
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  async function handleArchive() {
    if (!yearId) {
      setErrorMsg("Please select an academic year.");
      return;
    }
    const selected = promotions.find((p) => p.id === yearId);
    if (selected?.archived) {
      setErrorMsg("This year is already archived.");
      return;
    }
    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await api.patch(`/promotions/${yearId}`, { archived: true });
      setSuccessMsg("Academic year archived successfully.");
      setPromotions((prev) =>
        prev.map((p) => (p.id === yearId ? { ...p, archived: true } : p)),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to archive year.");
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
        title="Archive Academic Year"
        subtitle="Close classroom editing for a year while preserving records and historical class names."
        breadcrumbs={["Academics", "Classrooms", "Archive Year"]}
      />

      <SketchCard className="rounded-xl bg-white" title="Year Archive">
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

        {isLoading ? (
          <p className="text-sm text-zinc-400">Loading...</p>
        ) : (
          <div>
            <label className="text-xs text-zinc-500 m-2">Academic Year</label>
            <select
              value={yearId}
              onChange={(e) => { setYearId(e.target.value); setSuccessMsg(""); setErrorMsg(""); }}
              className="mt-1 w-56 rounded-md border border-zinc-200 px-2 py-2 text-sm"
            >
              {promotions.length === 0 ? (
                <option>No promotions found</option>
              ) : (
                promotions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}{p.archived ? " (Archived)" : ""}
                  </option>
                ))
              )}
            </select>
          </div>
        )}

        <p className="mt-3 text-sm text-zinc-600">
          This action requires confirmation and locks classroom edits for the selected year.
        </p>

        <button
          onClick={handleArchive}
          disabled={isSubmitting || isLoading || !yearId}
          className="mt-3 inline-flex items-center gap-1 rounded-md bg-[#1A1020] px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          <Archive size={14} /> {isSubmitting ? "Archiving..." : "Confirm Archive"}
        </button>
      </SketchCard>
    </div>
  );
}
