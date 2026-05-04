"use client";

import { useMemo, useState } from "react";
import {
  BookCheck,
  CalendarClock,
  ChevronLeft,
  FileCheck2,
  Plus,
  Save,
  ShieldCheck,
} from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import AcademicsActionButton from "@/components/admin/academics/shared/AcademicsActionButton";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import AcademicsStatusBadge from "@/components/admin/academics/shared/AcademicsStatusBadge";

type AssessmentKind = "Formative" | "Summative";
type ModerationState = "Draft" | "Pending" | "Approved";

type AssessmentItem = {
  id: string;
  title: string;
  term: string;
  classLevel: string;
  course: string;
  kind: AssessmentKind;
  method: string;
  scheduledDate: string;
  rebRegulated: boolean;
  moderation: ModerationState;
  rubricText: string;
  criteria: string[];
  weight: number;
};

const termOptions = ["Term 1, 2026", "Term 2, 2026", "Term 3, 2026"];

const initialAssessments: AssessmentItem[] = [
  {
    id: "ASM-001",
    title: "S1 Mathematics Weekly Quiz 4",
    term: "Term 2, 2026",
    classLevel: "S1",
    course: "Mathematics",
    kind: "Formative",
    method: "Quiz",
    scheduledDate: "2026-05-07",
    rebRegulated: false,
    moderation: "Approved",
    rubricText:
      "Assess computational fluency, problem interpretation, and reasoning clarity.",
    criteria: ["Accuracy", "Method", "Working steps"],
    weight: 10,
  },
  {
    id: "ASM-002",
    title: "S2 Integrated Science Practical",
    term: "Term 2, 2026",
    classLevel: "S2",
    course: "Integrated Science",
    kind: "Formative",
    method: "Practical",
    scheduledDate: "2026-05-10",
    rebRegulated: false,
    moderation: "Pending",
    rubricText:
      "Evaluate experiment setup, safety compliance, observation quality, and conclusion.",
    criteria: ["Setup", "Safety", "Observation notes", "Conclusion quality"],
    weight: 15,
  },
  {
    id: "ASM-003",
    title: "S5 MCE Mid-Term Economics Test",
    term: "Term 2, 2026",
    classLevel: "S5 MCE",
    course: "Economics",
    kind: "Summative",
    method: "CAT",
    scheduledDate: "2026-05-18",
    rebRegulated: true,
    moderation: "Pending",
    rubricText:
      "Measure concept application, diagram accuracy, case analysis, and structured argument.",
    criteria: ["Concept depth", "Application", "Data interpretation", "Argument quality"],
    weight: 30,
  },
  {
    id: "ASM-004",
    title: "S5 MPC Physics Practical CAT",
    term: "Term 2, 2026",
    classLevel: "S5 MPC",
    course: "Physics",
    kind: "Summative",
    method: "Practical CAT",
    scheduledDate: "2026-05-22",
    rebRegulated: true,
    moderation: "Draft",
    rubricText:
      "Score practical method, measurement precision, graph interpretation, and inference.",
    criteria: ["Method", "Precision", "Graph quality", "Inference"],
    weight: 25,
  },
  {
    id: "ASM-005",
    title: "P4 English Comprehension",
    term: "Term 2, 2026",
    classLevel: "P4",
    course: "English",
    kind: "Formative",
    method: "Written Assignment",
    scheduledDate: "2026-05-09",
    rebRegulated: false,
    moderation: "Approved",
    rubricText:
      "Check vocabulary understanding, inference, grammar usage, and expression quality.",
    criteria: ["Comprehension", "Vocabulary", "Grammar", "Expression"],
    weight: 10,
  },
  {
    id: "ASM-006",
    title: "S6 MCE End-Term Economics Exam",
    term: "Term 2, 2026",
    classLevel: "S6 MCE",
    course: "Economics",
    kind: "Summative",
    method: "Final Exam",
    scheduledDate: "2026-06-18",
    rebRegulated: true,
    moderation: "Draft",
    rubricText:
      "Align to REB blueprint: knowledge, application, structured response, and policy context.",
    criteria: ["Knowledge", "Application", "Structured response", "Policy context"],
    weight: 60,
  },
];

const rebRequiredChecks = [
  "Blueprint alignment signed by HoD",
  "Moderation before assessment date",
  "Rubric attached and published",
  "Evidence sheet template attached",
];

function moderationTone(state: ModerationState) {
  if (state === "Approved") return "success" as const;
  if (state === "Pending") return "warning" as const;
  return "neutral" as const;
}

function kindTone(kind: AssessmentKind) {
  return kind === "Formative" ? ("primary" as const) : ("danger" as const);
}

export default function AssessmentsSketch() {
  const [assessments, setAssessments] = useState<AssessmentItem[]>(initialAssessments);
  const [selectedTerm, setSelectedTerm] = useState(termOptions[1]);
  const [selectedKind, setSelectedKind] = useState<"All" | AssessmentKind>("All");
  const [selectedClass, setSelectedClass] = useState("All Classes");
  const [courseQuery, setCourseQuery] = useState("");
  const [selectedAssessmentId, setSelectedAssessmentId] = useState(initialAssessments[0]?.id ?? "");
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [newCriterion, setNewCriterion] = useState("");

  const classOptions = useMemo(
    () => ["All Classes", ...Array.from(new Set(assessments.map((a) => a.classLevel))).sort()],
    [assessments],
  );

  const filteredAssessments = useMemo(() => {
    const query = courseQuery.trim().toLowerCase();
    return assessments.filter((assessment) => {
      const termMatch = assessment.term === selectedTerm;
      const kindMatch = selectedKind === "All" || assessment.kind === selectedKind;
      const classMatch = selectedClass === "All Classes" || assessment.classLevel === selectedClass;
      const courseMatch =
        query.length === 0 ||
        assessment.course.toLowerCase().includes(query) ||
        assessment.title.toLowerCase().includes(query);
      return termMatch && kindMatch && classMatch && courseMatch;
    });
  }, [assessments, selectedTerm, selectedKind, selectedClass, courseQuery]);

  const selectedAssessment =
    assessments.find((assessment) => assessment.id === selectedAssessmentId) ??
    filteredAssessments[0] ??
    null;

  const summary = {
    total: filteredAssessments.length,
    formative: filteredAssessments.filter((a) => a.kind === "Formative").length,
    summative: filteredAssessments.filter((a) => a.kind === "Summative").length,
    rebRegulated: filteredAssessments.filter((a) => a.rebRegulated).length,
    pendingModeration: filteredAssessments.filter((a) => a.moderation !== "Approved").length,
  };

  const updateAssessment = <K extends keyof AssessmentItem>(
    id: string,
    key: K,
    value: AssessmentItem[K],
  ) => {
    setAssessments((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [key]: value } : item)),
    );
  };

  const addCriterion = () => {
    if (!selectedAssessment || !newCriterion.trim()) return;
    updateAssessment(selectedAssessment.id, "criteria", [
      ...selectedAssessment.criteria,
      newCriterion.trim(),
    ]);
    setNewCriterion("");
  };

  const removeCriterion = (index: number) => {
    if (!selectedAssessment) return;
    updateAssessment(
      selectedAssessment.id,
      "criteria",
      selectedAssessment.criteria.filter((_, i) => i !== index),
    );
  };

  const openAssessmentWorkspace = (assessmentId: string) => {
    setSelectedAssessmentId(assessmentId);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setDetailOpen(true);
        setDetailVisible(true);
      }),
    );
  };

  const closeAssessmentWorkspace = () => {
    setDetailVisible(false);
    setTimeout(() => setDetailOpen(false), 200);
  };

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Assessments"
        subtitle="Manage formative and summative assessments per class and course, including REB/CBC-regulated assessments with moderation and rubric workflows."
        breadcrumbs={["Academics", "Assessments"]}
        actions={
          <>
            <AcademicsActionButton icon={FileCheck2}>Moderation Queue</AcademicsActionButton>
            <AcademicsActionButton icon={Plus} tone="dark">
              New Assessment
            </AcademicsActionButton>
          </>
        }
      />

      {!detailOpen ? (
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Assessments (Filtered)</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">{summary.total}</p>
        </SketchCard>
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Formative</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">{summary.formative}</p>
        </SketchCard>
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Summative</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">{summary.summative}</p>
        </SketchCard>
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">REB/CBC Regulated</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">{summary.rebRegulated}</p>
        </SketchCard>
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Pending Moderation</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">{summary.pendingModeration}</p>
        </SketchCard>
      </section>
      ) : null}

      {!detailOpen ? (
      <section className="rounded-xl bg-[#F8FAFD] p-3 sm:p-4">
        <div className="grid gap-2 md:grid-cols-[repeat(4,minmax(0,1fr))]">
          <select
            value={selectedTerm}
            onChange={(e) => setSelectedTerm(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700"
          >
            {termOptions.map((term) => (
              <option key={term}>{term}</option>
            ))}
          </select>
          <select
            value={selectedKind}
            onChange={(e) => setSelectedKind(e.target.value as "All" | AssessmentKind)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700"
          >
            <option>All</option>
            <option>Formative</option>
            <option>Summative</option>
          </select>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700"
          >
            {classOptions.map((cls) => (
              <option key={cls}>{cls}</option>
            ))}
          </select>
          <input
            value={courseQuery}
            onChange={(e) => setCourseQuery(e.target.value)}
            placeholder="Search course or assessment"
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs outline-none focus:border-[#406AAF]"
          />
        </div>
      </section>
      ) : null}

      {!detailOpen ? (
      <section className="grid gap-4">
        <SketchCard className="rounded-xl bg-white p-0">
          <div className="border-b border-zinc-100 px-4 py-3">
            <h3 className="atlas-font text-sm font-black text-[#1A1020]">Assessment Register</h3>
            <p className="body-font mt-1 text-xs text-zinc-500">
              Per class and per course, covering both formative and summative plans.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-245 body-font text-xs">
              <thead>
                <tr className="text-left text-zinc-400">
                  {["Assessment", "Class", "Course", "Kind", "Date", "REB", "Moderation"].map((head) => (
                    <th key={head} className="px-4 py-3 font-medium">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredAssessments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-zinc-400">
                      No assessments found for this filter set.
                    </td>
                  </tr>
                ) : (
                  filteredAssessments.map((assessment) => (
                    <tr
                      key={assessment.id}
                      onClick={() => openAssessmentWorkspace(assessment.id)}
                      className={`cursor-pointer border-t border-zinc-100 text-[#1A1020] transition-colors hover:bg-zinc-50 ${
                        selectedAssessment?.id === assessment.id ? "bg-[#F7FAFF]" : ""
                      }`}
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold">{assessment.title}</p>
                        <p className="mt-0.5 text-[11px] text-zinc-500">{assessment.id}</p>
                      </td>
                      <td className="px-4 py-3 text-zinc-500">{assessment.classLevel}</td>
                      <td className="px-4 py-3 text-zinc-500">{assessment.course}</td>
                      <td className="px-4 py-3">
                        <AcademicsStatusBadge tone={kindTone(assessment.kind)}>
                          {assessment.kind}
                        </AcademicsStatusBadge>
                      </td>
                      <td className="px-4 py-3 text-zinc-500">{assessment.scheduledDate}</td>
                      <td className="px-4 py-3">
                        <AcademicsStatusBadge tone={assessment.rebRegulated ? "success" : "neutral"}>
                          {assessment.rebRegulated ? "CBC/REB" : "Internal"}
                        </AcademicsStatusBadge>
                      </td>
                      <td className="px-4 py-3">
                        <AcademicsStatusBadge tone={moderationTone(assessment.moderation)}>
                          {assessment.moderation}
                        </AcademicsStatusBadge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </SketchCard>
      </section>
      ) : null}

      {detailOpen ? (
        <section
          className={`space-y-4 rounded-2xl bg-white p-5 sm:p-6 transition-all duration-200 ease-out ${
            detailVisible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <SketchCard className="rounded-xl bg-white p-4">
            <div className="mb-3">
              <button
                onClick={closeAssessmentWorkspace}
                className="inline-flex items-center gap-1 body-font text-xs font-semibold text-zinc-400 transition-colors hover:text-[#1A1020]"
              >
                <ChevronLeft size={13} />
                Back to assessment register
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
              <div>
                <h3 className="atlas-font text-sm font-black text-[#1A1020]">Assessment Workspace</h3>
                <p className="body-font mt-1 text-xs text-zinc-500">Detail, moderation, and rubric authoring.</p>
              </div>
              <button
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white"
                type="button"
              >
                <Save size={12} />
                Save
              </button>
            </div>

            {selectedAssessment ? (
              <div className="mt-3 space-y-3">
                <div>
                  <p className="atlas-font text-sm font-black text-[#1A1020]">{selectedAssessment.title}</p>
                  <p className="body-font mt-1 text-xs text-zinc-500">
                    {selectedAssessment.classLevel} · {selectedAssessment.course} · {selectedAssessment.method}
                  </p>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="body-font text-[11px] text-zinc-500">Moderation</span>
                    <select
                      value={selectedAssessment.moderation}
                      onChange={(e) =>
                        updateAssessment(selectedAssessment.id, "moderation", e.target.value as ModerationState)
                      }
                      className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs"
                    >
                      <option>Draft</option>
                      <option>Pending</option>
                      <option>Approved</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="body-font text-[11px] text-zinc-500">Weight (%)</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={selectedAssessment.weight}
                      onChange={(e) => updateAssessment(selectedAssessment.id, "weight", Number(e.target.value))}
                      className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs"
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="body-font text-[11px] text-zinc-500">Rubric Notes</span>
                  <textarea
                    value={selectedAssessment.rubricText}
                    onChange={(e) => updateAssessment(selectedAssessment.id, "rubricText", e.target.value)}
                    rows={5}
                    placeholder="Write rubric guidance for this assessment"
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#406AAF]"
                  />
                </label>

                <div>
                  <p className="body-font text-[11px] text-zinc-500">Rubric Criteria</p>
                  <div className="mt-2 space-y-1.5">
                    {selectedAssessment.criteria.map((criterion, index) => (
                      <div
                        key={`${criterion}-${index}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2"
                      >
                        <span className="body-font text-xs text-zinc-700">{criterion}</span>
                        <button
                          onClick={() => removeCriterion(index)}
                          className="body-font text-[11px] font-semibold text-rose-600"
                          type="button"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input
                      value={newCriterion}
                      onChange={(e) => setNewCriterion(e.target.value)}
                      placeholder="Add criterion"
                      className="flex-1 rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs"
                    />
                    <button
                      onClick={addCriterion}
                      className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs font-semibold text-zinc-700"
                      type="button"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-3 body-font text-xs text-zinc-500">
                Select an assessment from the register to edit details and rubric.
              </p>
            )}
          </SketchCard>

          <SketchCard className="rounded-xl bg-white p-4">
            <div className="mb-2 flex items-center gap-2">
              <ShieldCheck size={14} className="text-emerald-600" />
              <h3 className="atlas-font text-sm font-black text-[#1A1020]">CBC/REB Compliance</h3>
            </div>
            <div className="space-y-2">
              {rebRequiredChecks.map((check) => (
                <div key={check} className="flex items-start gap-2 rounded-lg bg-zinc-50 px-3 py-2">
                  <BookCheck size={13} className="mt-0.5 text-[#406AAF]" />
                  <p className="body-font text-xs text-zinc-600">{check}</p>
                </div>
              ))}
            </div>
          </SketchCard>

          <SketchCard className="rounded-xl bg-white p-4">
            <div className="mb-2 flex items-center gap-2">
              <CalendarClock size={14} className="text-[#406AAF]" />
              <h3 className="atlas-font text-sm font-black text-[#1A1020]">Scheduling Notes</h3>
            </div>
            <p className="body-font text-xs text-zinc-600">
              Formative assessments are continuous and class-level. Summative assessments follow term windows and
              REB moderation requirements before publication.
            </p>
          </SketchCard>
        </section>
      ) : null}
    </div>
  );
}
