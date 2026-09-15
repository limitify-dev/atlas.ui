"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { api } from "@/lib/api";
import { getGrades, getPromotions, type Grade, type Promotion } from "@/lib/classrooms";
import { createCombination, getCombinations, type Combination } from "@/lib/combinations";

// Education levels that map to the mockData structure
const EDUCATION_LEVELS = [
  { value: "NURSERY",  schoolLevel: "NURSERY", label: "Nursery",          prefix: "N",  exampleGrades: "N1, N2, N3" },
  { value: "PRIMARY",  schoolLevel: "PRIMARY",  label: "Primary",          prefix: "P",  exampleGrades: "P1, P2, P3, P4, P5, P6" },
  { value: "ORDINARY", schoolLevel: "SENIOR",   label: "Lower Secondary",  prefix: "S",  exampleGrades: "S1, S2, S3" },
  { value: "ADVANCED", schoolLevel: "SENIOR",   label: "Upper Secondary",  prefix: "S",  exampleGrades: "S4 MCB, S5 PCB, S6 MPC" },
] as const;

export default function CreateClassroomPage() {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [isLoadingGrades, setIsLoadingGrades] = useState(true);

  // Grade selection or creation
  const [gradeMode, setGradeMode] = useState<"existing" | "new">("existing");
  const [selectedGradeId, setSelectedGradeId] = useState("");
  const [newGradeName, setNewGradeName] = useState("");
  const [newGradeCode, setNewGradeCode] = useState("");
  const [newGradeLevel, setNewGradeLevel] = useState<number>(1);
  const [newGradeEducationLevel, setNewGradeEducationLevel] = useState<typeof EDUCATION_LEVELS[number]["value"]>("PRIMARY");

  // Section info
  const [sectionName, setSectionName] = useState("");
  const [capacity, setCapacity] = useState<number | "">("");

  // Cohort the classroom belongs to
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [selectedPromotionId, setSelectedPromotionId] = useState("");

  // Subject combination (Advanced Level only)
  const [combinations, setCombinations] = useState<Combination[]>([]);
  const [combinationMode, setCombinationMode] = useState<"none" | "existing" | "new">("none");
  const [selectedCombinationId, setSelectedCombinationId] = useState("");
  const [newCombinationName, setNewCombinationName] = useState("");
  const [newCombinationCode, setNewCombinationCode] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    getGrades()
      .then((res) => {
        setGrades(res.items ?? []);
        if (res.items?.length) {
          setSelectedGradeId(res.items[0].id);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoadingGrades(false));
    getCombinations()
      .then(setCombinations)
      .catch(() => {});
    getPromotions()
      .then((res) => {
        const list = res.items ?? [];
        setPromotions(list);
        // Default new classrooms to the currently-open cohort.
        setSelectedPromotionId(
          (list.find((p) => p.isActive) ?? list[0])?.id ?? "",
        );
      })
      .catch(() => {});
  }, []);

  async function handleSubmit() {
    if (!sectionName.trim()) {
      setErrorMsg("Section name is required (e.g. A, B, MCB).");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      let gradeId = selectedGradeId;

      // Create grade first if in "new" mode
      if (gradeMode === "new") {
        if (!newGradeName.trim() || !newGradeCode.trim()) {
          setErrorMsg("Grade name and code are required.");
          setIsSubmitting(false);
          return;
        }
        const eduLevel = EDUCATION_LEVELS.find((l) => l.value === newGradeEducationLevel)!;
        const gradeRes = await api.post<Grade>("/grades", {
          name: newGradeName.trim(),
          code: newGradeCode.trim().toUpperCase(),
          level: newGradeLevel,
          schoolLevel: eduLevel.schoolLevel,
          educationLevel: newGradeEducationLevel,
        });
        gradeId = gradeRes.data.id;
        // Refresh grades list
        setGrades((prev) => [...prev, gradeRes.data]);
        setSelectedGradeId(gradeId);
        setGradeMode("existing");
      }

      if (!gradeId) {
        setErrorMsg("Please select or create a grade.");
        setIsSubmitting(false);
        return;
      }

      // Resolve an optional subject combination for Advanced Level classrooms
      let combinationId: string | undefined;
      if (isAdvanced && combinationMode === "existing") {
        if (!selectedCombinationId) {
          setErrorMsg("Select a subject combination, or choose another option.");
          setIsSubmitting(false);
          return;
        }
        combinationId = selectedCombinationId;
      } else if (isAdvanced && combinationMode === "new") {
        if (!newCombinationName.trim() || !newCombinationCode.trim()) {
          setErrorMsg("Combination name and code are required.");
          setIsSubmitting(false);
          return;
        }
        const comb = await createCombination({
          name: newCombinationName.trim(),
          code: newCombinationCode.trim().toUpperCase(),
        });
        combinationId = comb.id;
        setCombinations((prev) => [...prev, comb]);
      }

      await api.post("/sections", {
        gradeId,
        name: sectionName.trim(),
        capacity: capacity !== "" ? Number(capacity) : undefined,
        combinationId,
        promotionId: selectedPromotionId || undefined,
      });

      setSuccessMsg("Classroom created successfully.");
      setSectionName("");
      setCapacity("");
      setNewGradeName("");
      setNewGradeCode("");
      setNewCombinationName("");
      setNewCombinationCode("");
      setCombinationMode("none");
      setSelectedCombinationId("");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to create classroom.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const selectedEduLevel = EDUCATION_LEVELS.find((l) => l.value === newGradeEducationLevel);
  const selectedGrade = grades.find((g) => g.id === selectedGradeId);
  const effectiveEduLevel =
    gradeMode === "new"
      ? newGradeEducationLevel
      : ((selectedGrade)?.educationLevel as string | undefined);
  const isAdvanced = effectiveEduLevel === "ADVANCED";

  return (
    <div className="space-y-5 p-4 sm:p-6 lg:p-8">
      <Link
        href="/setup/classrooms"
        className="inline-flex items-center gap-1 body-font text-sm text-zinc-600 hover:text-zinc-900"
      >
        <ArrowLeft size={14} /> Back to Classrooms
      </Link>

      <AcademicsSectionHeader
        title="Create Classroom"
        subtitle="Select an existing grade or create a new one, then define the section."
        breadcrumbs={["School Setup", "Classrooms", "Create"]}
      />

      <SketchCard className="rounded-xl bg-white w-full max-w-2xl" title="New Classroom">
        {successMsg && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 body-font text-sm text-emerald-700">
            {successMsg}
          </div>
        )}
        {errorMsg && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 body-font text-sm text-rose-700">
            {errorMsg}
          </div>
        )}

        {/* Grade step */}
        <div className="space-y-3">
          <div>
            <p className="body-font text-xs font-semibold text-zinc-600 mb-2">Step 1 — Grade</p>
            <div className="flex gap-2 mb-3">
              <button
                onClick={() => setGradeMode("existing")}
                className={`px-3 py-1.5 rounded-lg body-font text-xs font-medium border transition-all ${gradeMode === "existing" ? "bg-[#406AAF] text-white border-[#406AAF]" : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"}`}
              >
                Use existing grade
              </button>
              <button
                onClick={() => setGradeMode("new")}
                className={`px-3 py-1.5 rounded-lg body-font text-xs font-medium border transition-all ${gradeMode === "new" ? "bg-[#406AAF] text-white border-[#406AAF]" : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"}`}
              >
                Create new grade
              </button>
            </div>

            {gradeMode === "existing" ? (
              <div>
                <label className="body-font text-xs text-zinc-500">Select Grade</label>
                <select
                  value={selectedGradeId}
                  onChange={(e) => setSelectedGradeId(e.target.value)}
                  disabled={isLoadingGrades}
                  className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 body-font text-sm text-zinc-700 outline-none focus:border-[#406AAF] disabled:opacity-60"
                >
                  {isLoadingGrades ? (
                    <option>Loading grades…</option>
                  ) : grades.length === 0 ? (
                    <option value="">No grades found — create one first</option>
                  ) : (
                    grades.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} ({g.code})
                      </option>
                    ))
                  )}
                </select>
                {grades.length === 0 && !isLoadingGrades && (
                  <p className="mt-1 body-font text-xs text-amber-700">
                    No grades exist yet. Switch to &quot;Create new grade&quot; to add one.
                  </p>
                )}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="body-font text-xs text-zinc-500">Grade Name</label>
                  <input
                    value={newGradeName}
                    onChange={(e) => setNewGradeName(e.target.value)}
                    placeholder="e.g. Senior 1, Primary 3"
                    className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
                  />
                </div>
                <div>
                  <label className="body-font text-xs text-zinc-500">Short Code</label>
                  <input
                    value={newGradeCode}
                    onChange={(e) => setNewGradeCode(e.target.value.toUpperCase())}
                    placeholder="e.g. S1, P3, N2"
                    maxLength={8}
                    className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
                  />
                </div>
                <div>
                  <label className="body-font text-xs text-zinc-500">Education Level</label>
                  <select
                    value={newGradeEducationLevel}
                    onChange={(e) => setNewGradeEducationLevel(e.target.value as typeof EDUCATION_LEVELS[number]["value"])}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
                  >
                    {EDUCATION_LEVELS.map((l) => (
                      <option key={l.value} value={l.value}>{l.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="body-font text-xs text-zinc-500">Level Number</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={newGradeLevel}
                    onChange={(e) => setNewGradeLevel(parseInt(e.target.value) || 1)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
                  />
                </div>
                {selectedEduLevel && (
                  <div className="sm:col-span-2 rounded-lg bg-[#EEF4FB] px-3 py-2 border border-[#406AAF]/20">
                    <p className="body-font text-xs text-[#406AAF] font-semibold mb-1">
                      {selectedEduLevel.label} Education Level
                    </p>
                    <p className="body-font text-xs text-zinc-600">
                      Examples: <strong>{selectedEduLevel.exampleGrades}</strong>
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Section step */}
          <div>
            <p className="body-font text-xs font-semibold text-zinc-600 mb-2">Step 2 — Section / Classroom</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="body-font text-xs text-zinc-500">Section Name</label>
                <input
                  value={sectionName}
                  onChange={(e) => setSectionName(e.target.value)}
                  placeholder="e.g. A, B, MCB, PCB"
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
                />
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">Capacity (optional)</label>
                <input
                  type="number"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value === "" ? "" : parseInt(e.target.value))}
                  placeholder="e.g. 40"
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="body-font text-xs text-zinc-500">Academic year</label>
                <select
                  value={selectedPromotionId}
                  onChange={(e) => setSelectedPromotionId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 body-font text-sm text-zinc-700 outline-none focus:border-[#406AAF]"
                >
                  {promotions.length === 0 ? (
                    <option value="">No academic years — create one in School Setup → Academic Years</option>
                  ) : (
                    promotions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                        {p.isActive ? " (active)" : ""}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>
            {(gradeMode === "existing" && selectedGrade && sectionName) && (
              <div className="mt-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 body-font text-xs text-zinc-600">
                Will create: <strong>{(selectedGrade).code || selectedGrade.name} {sectionName}</strong>
              </div>
            )}
            {(gradeMode === "new" && newGradeCode && sectionName) && (
              <div className="mt-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 body-font text-xs text-zinc-600">
                Will create: <strong>{newGradeCode} {sectionName}</strong>
              </div>
            )}
          </div>

          {/* Combination step — Advanced Level only (optional) */}
          {isAdvanced && (
            <div>
              <p className="body-font text-xs font-semibold text-zinc-600 mb-2">
                Step 3 — Subject Combination{" "}
                <span className="font-normal text-zinc-400">(optional, for Advanced Level)</span>
              </p>
              <div className="flex flex-wrap gap-2 mb-3">
                {([
                  { v: "none", label: "No combination" },
                  { v: "existing", label: "Use existing" },
                  { v: "new", label: "Create new" },
                ] as const).map((opt) => (
                  <button
                    key={opt.v}
                    onClick={() => setCombinationMode(opt.v)}
                    className={`px-3 py-1.5 rounded-lg body-font text-xs font-medium border transition-all ${
                      combinationMode === opt.v
                        ? "bg-[#1A1020] text-white border-[#1A1020]"
                        : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {combinationMode === "existing" && (
                <div>
                  <label className="body-font text-xs text-zinc-500">Select Combination</label>
                  <select
                    value={selectedCombinationId}
                    onChange={(e) => setSelectedCombinationId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 body-font text-sm text-zinc-700 outline-none focus:border-[#406AAF]"
                  >
                    <option value="">— Select a combination —</option>
                    {combinations.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                  {combinations.length === 0 && (
                    <p className="mt-1 body-font text-xs text-amber-700">
                      No combinations yet. Switch to &quot;Create new&quot; to add one.
                    </p>
                  )}
                </div>
              )}

              {combinationMode === "new" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="body-font text-xs text-zinc-500">Combination Name</label>
                    <input
                      value={newCombinationName}
                      onChange={(e) => setNewCombinationName(e.target.value)}
                      placeholder="e.g. Maths-Physics-Computer Science"
                      className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
                    />
                  </div>
                  <div>
                    <label className="body-font text-xs text-zinc-500">Code</label>
                    <input
                      value={newCombinationCode}
                      onChange={(e) => setNewCombinationCode(e.target.value.toUpperCase())}
                      placeholder="e.g. MPC, PCB, MEG"
                      maxLength={12}
                      className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
                    />
                  </div>
                  <p className="sm:col-span-2 body-font text-xs text-zinc-400">
                    You can attach subjects to this combination later from Academics → Subjects.
                  </p>
                </div>
              )}
            </div>
          )}

          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#406AAF] px-4 py-2.5 body-font text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60 transition-opacity"
          >
            <Plus size={14} /> {isSubmitting ? "Creating…" : "Create Classroom"}
          </button>
        </div>
      </SketchCard>
    </div>
  );
}
