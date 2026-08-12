"use client";

import { useEffect, useMemo, useState } from "react";
import { Save, X, ChevronRight } from "lucide-react";
import GradeLevelPills from "@/components/admin/academics/shared/GradeLevelPills";
import SketchCard from "@/components/admin/common/SketchCard";
import { TableSkeleton } from "@/components/ui/Skeletons";
import { api } from "@/lib/api";
import { getMyTeacherProfile, type MyTeacherProfile } from "@/lib/teacher-portal";
import {
  type Grade,
  type Section,
} from "@/lib/classrooms";

type Student = {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string;
  photoUrl?: string | null;
};

type GradeRow = {
  studentId: string;
  percentage: string;
  comment: string;
};

type ExistingGrade = {
  studentId: string;
  percentage: number;
  comment?: string | null;
};

function gradeLetter(pct: number): string {
  if (pct >= 80) return "A";
  if (pct >= 70) return "B";
  if (pct >= 60) return "C";
  if (pct >= 50) return "D";
  return "F";
}

function gradeColor(letter: string): string {
  switch (letter) {
    case "A":
      return "text-emerald-700 bg-emerald-50 border-emerald-200";
    case "B":
      return "text-blue-700 bg-blue-50 border-blue-200";
    case "C":
      return "text-amber-700 bg-amber-50 border-amber-200";
    case "D":
      return "text-orange-700 bg-orange-50 border-orange-200";
    default:
      return "text-rose-700 bg-rose-50 border-rose-200";
  }
}

function PillButton({
  label,
  sublabel,
  active,
  onClick,
}: {
  label: string;
  sublabel?: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex flex-col items-center rounded-xl border px-3.5 py-2 body-font text-sm font-semibold transition-colors focus:outline-none ${
        active
          ? "border-[#427AB5] bg-[#427AB5] text-white"
          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
      }`}
    >
      <span>{label}</span>
      {sublabel && (
        <span
          className={`text-[10px] font-normal mt-0.5 ${active ? "text-zinc-300" : "text-zinc-400"}`}
        >
          {sublabel}
        </span>
      )}
    </button>
  );
}

function SelectorRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="body-font text-xs text-zinc-400 whitespace-nowrap pt-2.5 w-16 shrink-0 text-right">
        {label}
      </span>
      <ChevronRight size={13} className="text-zinc-300 mt-2.5 shrink-0" />
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export default function TeacherGradingPage() {
  const [profile, setProfile] = useState<MyTeacherProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  // Selectors
  const [selectedGradeId, setSelectedGradeId] = useState<string | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [term, setTerm] = useState("");

  // Data
  const [students, setStudents] = useState<Student[]>([]);
  const [rows, setRows] = useState<GradeRow[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    getMyTeacherProfile()
      .then(setProfile)
      .catch(() => setProfile(null))
      .finally(() => setIsLoadingProfile(false));
  }, []);

  const teacherSections = useMemo(() => {
    if (!profile) return [] as Section[];
    return profile.sections.map((s) => ({
      id: s.id,
      name: s.name,
      gradeId: s.gradeId,
      gradeName: s.grade?.name,
    } as Section));
  }, [profile]);

  const teacherGrades = useMemo(() => {
    if (!profile) return [] as Grade[];
    const seen = new Set<string>();
    const result: Grade[] = [];
    for (const s of profile.sections) {
      if (!s.grade || !s.grade.id || seen.has(s.grade.id)) continue;
      seen.add(s.grade.id);
      result.push({
        id: s.grade.id,
        name: s.grade.name ?? "",
        code: s.grade.code,
        level: 0,
        schoolLevel: "PRIMARY",
        educationLevel: "PRIMARY",
        tenantId: "",
        createdAt: "",
      } as Grade);
    }
    return result;
  }, [profile]);

  const accessibleSections = useMemo(() => {
    if (!selectedGradeId || teacherSections.length === 0) return [] as Section[];
    return teacherSections.filter((s) => s.gradeId === selectedGradeId);
  }, [selectedGradeId, teacherSections]);

  useEffect(() => {
    setSelectedSectionId("");
  }, [selectedGradeId]);

  useEffect(() => {
    if (accessibleSections.length === 1) {
      setSelectedSectionId(accessibleSections[0].id);
    }
  }, [accessibleSections]);

  const selectedGrade = useMemo(
    () => teacherGrades.find((g) => g.id === selectedGradeId) ?? null,
    [teacherGrades, selectedGradeId],
  );

  const selectedSection = useMemo(
    () => accessibleSections.find((s) => s.id === selectedSectionId) ?? null,
    [accessibleSections, selectedSectionId],
  );

  const availableSubjects = useMemo(() => {
    if (!profile || !selectedSection) return profile?.subjects ?? [];
    return profile.subjects.filter((s) => s.gradeId === selectedSection.gradeId);
  }, [profile, selectedSection]);

  useEffect(() => {
    if (selectedSection && availableSubjects.length > 0 && !selectedSubjectId) {
      setSelectedSubjectId(availableSubjects[0].id);
    }
  }, [selectedSection, availableSubjects, selectedSubjectId]);

  // Load students + existing grades when section + subject + term are set
  useEffect(() => {
    if (!selectedSectionId || !selectedSubjectId || !term.trim()) {
      setStudents([]);
      setRows([]);
      return;
    }

    setIsLoadingStudents(true);
    setSaveError(null);
    setSaveSuccess(false);

    Promise.all([
      api.get<Student[]>(`/academics/students?sectionId=${selectedSectionId}`),
      api.get<ExistingGrade[]>(
        `/academics/grades?subjectId=${selectedSubjectId}&sectionId=${selectedSectionId}&term=${encodeURIComponent(term)}`,
      ),
    ])
      .then(([studentsRes, gradesRes]) => {
        const studs = Array.isArray(studentsRes.data) ? studentsRes.data : [];
        const existing = Array.isArray(gradesRes.data) ? gradesRes.data : [];
        const gradeMap = new Map(existing.map((g) => [g.studentId, g]));
        setStudents(studs);
        setRows(
          studs.map((s) => {
            const eg = gradeMap.get(s.id);
            return {
              studentId: s.id,
              percentage: eg != null ? String(eg.percentage) : "",
              comment: eg?.comment ?? "",
            };
          }),
        );
      })
      .catch(() => {
        setStudents([]);
        setRows([]);
      })
      .finally(() => setIsLoadingStudents(false));
  }, [selectedSectionId, selectedSubjectId, term]);

  function updateRow(idx: number, field: "percentage" | "comment", value: string) {
    setRows((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      return next;
    });
  }

  async function saveDraft() {
    if (!selectedSectionId || !selectedSubjectId || !term.trim()) return;
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    const grades = rows
      .filter((r) => r.percentage.trim() !== "")
      .map((r) => ({
        studentId: r.studentId,
        percentage: parseFloat(r.percentage),
        comment: r.comment.trim() || undefined,
      }))
      .filter((r) => !isNaN(r.percentage));

    try {
      await api.post("/academics/grades/bulk", {
        subjectId: selectedSubjectId,
        sectionId: selectedSectionId,
        term,
        grades,
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save grades.");
    } finally {
      setSaving(false);
    }
  }

  if (isLoadingProfile) {
    return (
      <p className="body-font p-4 text-sm text-zinc-400 sm:p-6">Loading…</p>
    );
  }

  const noClasses = (profile?.sections.length ?? 0) === 0;

  return (
    <div className="space-y-5 p-4 sm:p-6">
      {/* Header */}
      <div>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">
          Grade Students
        </h1>
        <p className="body-font mt-0.5 text-sm text-zinc-500">
          Enter term grades for your classes and subjects.
        </p>
      </div>

      {noClasses && (
        <SketchCard className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="body-font text-xs font-semibold text-amber-800">
            You are not assigned to any classes yet. Ask an administrator to
            assign your classrooms and subjects before grading.
          </p>
        </SketchCard>
      )}

      {/* Selectors */}
      <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
        <div className="flex items-center justify-between mb-4">
          <p className="body-font text-xs font-semibold text-zinc-500 uppercase tracking-wide">
            Select Classroom
          </p>
          {selectedGradeId && (
            <button
              onClick={() => {
                setSelectedGradeId(null);
                setSelectedSectionId("");
                setSelectedSubjectId("");
                setTerm("");
              }}
              className="inline-flex items-center gap-1 body-font text-xs text-zinc-400 hover:text-zinc-600"
            >
              <X size={11} /> Clear
            </button>
          )}
        </div>

        {!profile ? (
          <p className="body-font text-xs text-zinc-400">Loading...</p>
        ) : (
          <div className="space-y-3">
            {teacherGrades.length > 0 && (
              <GradeLevelPills
                grades={teacherGrades}
                value={selectedGradeId ?? ""}
                onChange={(id) => {
                  const g = teacherGrades.find((x) => x.id === id);
                  if (g) {
                    setSelectedGradeId(id);
                    setSelectedSectionId("");
                    setSelectedSubjectId("");
                    setTerm("");
                  }
                }}
              />
            )}

            {selectedGradeId && accessibleSections.length > 1 && (
              <SelectorRow label="Class">
                {accessibleSections.map((s) => (
                  <PillButton
                    key={s.id}
                    label={s.name}
                    active={selectedSectionId === s.id}
                    onClick={() => {
                      setSelectedSectionId(s.id);
                      setSelectedSubjectId("");
                    }}
                  />
                ))}
              </SelectorRow>
            )}

            {selectedSectionId && (
              <SelectorRow label="Subject">
                {availableSubjects.map((s) => (
                  <PillButton
                    key={s.id}
                    label={s.name}
                    active={selectedSubjectId === s.id}
                    onClick={() => setSelectedSubjectId(s.id)}
                  />
                ))}
              </SelectorRow>
            )}

            {selectedSectionId && (
              <div className="mt-1 flex items-center gap-2 rounded-xl bg-zinc-50 border border-zinc-100 px-3 py-2">
                <span className="body-font text-xs text-zinc-500">
                  Viewing:
                </span>
                <span className="body-font text-xs font-semibold text-[#1A1020]">
                  {selectedGrade?.name ?? ""}{selectedSection?.name ?? selectedSectionId}
                  {selectedSubjectId ? ` · ${availableSubjects.find((s) => s.id === selectedSubjectId)?.name ?? ""}` : ""}
                </span>
              </div>
            )}

            <SelectorRow label="Term">
              {(["Term 1", "Term 2", "Term 3"] as const).map((t) => (
                <PillButton
                  key={t}
                  label={t}
                  active={term === t}
                  onClick={() => setTerm(t)}
                />
              ))}
            </SelectorRow>
          </div>
        )}
      </SketchCard>

      {/* Grades table */}
      {selectedSectionId && selectedSubjectId && term.trim() && (
        <SketchCard className="rounded-xl bg-white p-0">
          {isLoadingStudents ? (
            <div className="p-4">
              <TableSkeleton columns={5} minWidth="480px" />
            </div>
          ) : students.length === 0 ? (
            <p className="body-font p-6 text-sm text-zinc-400">
              No students found in this section.
            </p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-120 body-font text-xs">
                  <thead>
                    <tr className="text-left text-zinc-400 border-b border-zinc-100">
                      {["Student", "ID", "Score (0–100)", "Grade", "Comment"].map(
                        (h) => (
                          <th key={h} className="px-4 py-3 font-medium">
                            {h}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student, idx) => {
                      const row = rows[idx];
                      const pctNum =
                        row?.percentage.trim() !== ""
                          ? parseFloat(row.percentage)
                          : NaN;
                      const letter = !isNaN(pctNum)
                        ? gradeLetter(pctNum)
                        : null;
                      return (
                        <tr
                          key={student.id}
                          className="border-t border-zinc-100 text-[#1A1020] hover:bg-zinc-50"
                        >
                          <td className="px-4 py-2.5 font-semibold">
                            {student.firstName} {student.lastName}
                          </td>
                          <td className="px-4 py-2.5 text-zinc-500">
                            {student.studentId}
                          </td>
                          <td className="px-4 py-2.5">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step={0.5}
                              value={row?.percentage ?? ""}
                              onChange={(e) =>
                                updateRow(idx, "percentage", e.target.value)
                              }
                              placeholder="—"
                              className="w-20 rounded-lg border border-zinc-200 px-2 py-1.5 body-font text-xs outline-none focus:border-[#427AB5] text-center"
                            />
                          </td>
                          <td className="px-4 py-2.5">
                            {letter ? (
                              <span
                                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${gradeColor(letter)}`}
                              >
                                {letter}
                              </span>
                            ) : (
                              <span className="text-zinc-300">—</span>
                            )}
                          </td>
                          <td className="px-4 py-2.5">
                            <input
                              type="text"
                              value={row?.comment ?? ""}
                              onChange={(e) =>
                                updateRow(idx, "comment", e.target.value)
                              }
                              placeholder="Optional comment"
                              className="w-full max-w-56 rounded-lg border border-zinc-200 px-2 py-1.5 body-font text-xs outline-none focus:border-[#427AB5]"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Save bar */}
              <div className="flex items-center justify-between gap-3 border-t border-zinc-100 px-4 py-3">
                <div className="body-font text-[11px] text-zinc-400">
                  {rows.filter((r) => r.percentage.trim() !== "").length} of{" "}
                  {students.length} students graded
                </div>
                <div className="flex items-center gap-3">
                  {saveError && (
                    <p className="body-font text-xs font-semibold text-rose-600">
                      {saveError}
                    </p>
                  )}
                  {saveSuccess && (
                    <p className="body-font text-xs font-semibold text-emerald-600">
                      Grades saved!
                    </p>
                  )}
                  <button
                    onClick={saveDraft}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1020] px-4 py-2 body-font text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
                  >
                    <Save size={12} />
                    {saving ? "Saving…" : "Save Draft"}
                  </button>
                </div>
              </div>
            </>
          )}
        </SketchCard>
      )}
    </div>
  );
}
