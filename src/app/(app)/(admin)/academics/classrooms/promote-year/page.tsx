"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRightLeft } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { api } from "@/lib/api";
import { getPromotions, type Promotion } from "@/lib/classrooms";

export default function PromoteYearPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fromYearId, setFromYearId] = useState("");
  const [toYearId, setToYearId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    getPromotions()
      .then((res) => {
        const items = res.items ?? [];
        setPromotions(items);
        if (items.length > 0) setFromYearId(items[0].id);
        if (items.length > 1) setToYearId(items[1].id);
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  async function handlePromote() {
    if (!fromYearId) {
      setErrorMsg("Please select a source academic year.");
      return;
    }
    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await api.post(`/promotions/${fromYearId}/roster`);
      setSuccessMsg("Promotion completed successfully.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to run promotion.");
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
        title="Promote To Next Year"
        subtitle="Clone classroom structure and move student cohorts into the next academic year."
        breadcrumbs={["Academics", "Classrooms", "Promote Year"]}
      />

      <SketchCard className="rounded-xl bg-white" title="Promotion Setup">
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
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="text-xs text-zinc-500">From Academic Year</label>
              <select
                value={fromYearId}
                onChange={(e) => setFromYearId(e.target.value)}
                className="mt-1 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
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

            <div>
              <label className="text-xs text-zinc-500">To Academic Year</label>
              <select
                value={toYearId}
                onChange={(e) => setToYearId(e.target.value)}
                className="mt-1 w-full rounded-md border border-zinc-200 px-2 py-2 text-sm"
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
          </div>
        )}

        <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-600">
          This will create next-year classroom records and prepare promotion mappings.
        </div>

        <button
          onClick={handlePromote}
          disabled={isSubmitting || isLoading}
          className="mt-3 inline-flex items-center gap-1 rounded-md bg-[#1A1020] px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          <ArrowRightLeft size={14} /> {isSubmitting ? "Running..." : "Run Promotion"}
        </button>
      </SketchCard>
    </div>
  );
}
