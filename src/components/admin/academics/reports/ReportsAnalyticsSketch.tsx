"use client";

import { useMemo, useState } from "react";
import {
  BarChart3,
  ChevronLeft,
  Download,
  FileDown,
  FileSpreadsheet,
  GraduationCap,
} from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import AcademicsActionButton from "@/components/admin/academics/shared/AcademicsActionButton";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import AcademicsStatusBadge from "@/components/admin/academics/shared/AcademicsStatusBadge";

type ReportType = "Term" | "Annual";

type StudentTermSnapshot = {
  interim: Record<string, number>;
  term: Record<string, number>;
  comment: string;
};

type StudentReportProfile = {
  id: string;
  name: string;
  classLevel: string;
  snapshots: Record<string, StudentTermSnapshot>;
};

type ClassReportBundle = {
  classLevel: string;
  courses: string[];
  students: StudentReportProfile[];
};

const termOptions = ["Term 1, 2026", "Term 2, 2026", "Term 3, 2026"];

const academicReports = [
  { name: "Academic Performance Summary", scope: "Whole School", format: "PDF", status: "Ready" },
  { name: "CBC Competency Attainment", scope: "REB Regulated", format: "XLSX", status: "Running" },
  { name: "Assessment Quality & Moderation", scope: "Academics", format: "PDF", status: "Queued" },
  { name: "Promotion & Progression Analysis", scope: "Per Class", format: "CSV", status: "Ready" },
];

const classReportsData: ClassReportBundle[] = [
  {
    classLevel: "S1",
    courses: ["Mathematics", "English", "Integrated Science", "Kinyarwanda"],
    students: [
      {
        id: "STU-201",
        name: "Ariella Uwase",
        classLevel: "S1",
        snapshots: {
          "Term 2, 2026": {
            interim: { Mathematics: 74, English: 70, "Integrated Science": 76, Kinyarwanda: 81 },
            term: { Mathematics: 78, English: 73, "Integrated Science": 79, Kinyarwanda: 84 },
            comment: "Consistent progress. Improve English composition.",
          },
        },
      },
      {
        id: "STU-202",
        name: "Benigne Irakoze",
        classLevel: "S1",
        snapshots: {
          "Term 2, 2026": {
            interim: { Mathematics: 66, English: 61, "Integrated Science": 64, Kinyarwanda: 69 },
            term: { Mathematics: 71, English: 65, "Integrated Science": 67, Kinyarwanda: 72 },
            comment: "Needs reinforcement in science practical and reading tasks.",
          },
        },
      },
      {
        id: "STU-203",
        name: "Claudine Ineza",
        classLevel: "S1",
        snapshots: {
          "Term 2, 2026": {
            interim: { Mathematics: 82, English: 77, "Integrated Science": 84, Kinyarwanda: 86 },
            term: { Mathematics: 86, English: 80, "Integrated Science": 88, Kinyarwanda: 89 },
            comment: "Excellent learner. Maintain pace and peer support role.",
          },
        },
      },
    ],
  },
  {
    classLevel: "S5 MCE",
    courses: ["Economics", "Entrepreneurship", "English", "General Paper"],
    students: [
      {
        id: "STU-510",
        name: "Diane Mukantwari",
        classLevel: "S5 MCE",
        snapshots: {
          "Term 2, 2026": {
            interim: { Economics: 79, Entrepreneurship: 83, English: 70, "General Paper": 74 },
            term: { Economics: 84, Entrepreneurship: 86, English: 73, "General Paper": 78 },
            comment: "Strong applied analysis. Improve exam pacing in essays.",
          },
        },
      },
      {
        id: "STU-511",
        name: "Eric Nshimiyimana",
        classLevel: "S5 MCE",
        snapshots: {
          "Term 2, 2026": {
            interim: { Economics: 68, Entrepreneurship: 72, English: 64, "General Paper": 66 },
            term: { Economics: 72, Entrepreneurship: 75, English: 68, "General Paper": 69 },
            comment: "Progressing steadily; needs support in argument structure.",
          },
        },
      },
      {
        id: "STU-512",
        name: "Fatuma Niyonsaba",
        classLevel: "S5 MCE",
        snapshots: {
          "Term 2, 2026": {
            interim: { Economics: 86, Entrepreneurship: 88, English: 79, "General Paper": 82 },
            term: { Economics: 90, Entrepreneurship: 92, English: 82, "General Paper": 85 },
            comment: "Top performer. Excellent depth and application skills.",
          },
        },
      },
    ],
  },
  {
    classLevel: "P4",
    courses: ["Mathematics", "English", "Science", "Social Studies"],
    students: [
      {
        id: "STU-401",
        name: "Grace Ishimwe",
        classLevel: "P4",
        snapshots: {
          "Term 2, 2026": {
            interim: { Mathematics: 72, English: 75, Science: 70, "Social Studies": 74 },
            term: { Mathematics: 76, English: 78, Science: 73, "Social Studies": 77 },
            comment: "Good effort. Keep strengthening science vocabulary.",
          },
        },
      },
      {
        id: "STU-402",
        name: "Habimana Joel",
        classLevel: "P4",
        snapshots: {
          "Term 2, 2026": {
            interim: { Mathematics: 62, English: 68, Science: 64, "Social Studies": 66 },
            term: { Mathematics: 67, English: 70, Science: 67, "Social Studies": 69 },
            comment: "Improving steadily with regular homework support.",
          },
        },
      },
      {
        id: "STU-403",
        name: "Iradukunda Brian",
        classLevel: "P4",
        snapshots: {
          "Term 2, 2026": {
            interim: { Mathematics: 88, English: 83, Science: 86, "Social Studies": 84 },
            term: { Mathematics: 91, English: 86, Science: 89, "Social Studies": 87 },
            comment: "Excellent consistency and participation.",
          },
        },
      },
    ],
  },
];

function statusTone(status: string) {
  if (status === "Ready") return "success" as const;
  if (status === "Running") return "primary" as const;
  return "warning" as const;
}

export default function ReportsAnalyticsSketch() {
  const [selectedTerm, setSelectedTerm] = useState(termOptions[1]);
  const [reportType, setReportType] = useState<ReportType>("Term");
  const [selectedClass, setSelectedClass] = useState(classReportsData[0]?.classLevel ?? "");
  const [classQuery, setClassQuery] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState("");

  const classOptions = useMemo(
    () => classReportsData.map((bundle) => bundle.classLevel),
    [],
  );
  const filteredClassOptions = useMemo(() => {
    const query = classQuery.trim().toLowerCase();
    const base =
      query.length === 0
        ? classOptions
        : classOptions.filter((classLevel) =>
            classLevel.toLowerCase().includes(query),
          );
    const withSelected = base.includes(selectedClass)
      ? base
      : [selectedClass, ...base];
    return Array.from(new Set(withSelected));
  }, [classOptions, classQuery, selectedClass]);

  const selectedClassBundle =
    classReportsData.find((bundle) => bundle.classLevel === selectedClass) ?? classReportsData[0];

  const classRows = useMemo(() => {
    if (!selectedClassBundle) return [];
    const rows = selectedClassBundle.students.map((student) => {
      const snapshots = Object.values(student.snapshots);
      const termSnapshot =
        student.snapshots[selectedTerm] ?? snapshots[0];

      const grades =
        reportType === "Annual"
          ? selectedClassBundle.courses.reduce<Record<string, number>>((acc, course) => {
              const scores = snapshots.map((snap) => snap.term[course]).filter((score): score is number => typeof score === "number");
              const avg = scores.length
                ? scores.reduce((sum, score) => sum + score, 0) / scores.length
                : 0;
              acc[course] = Number(avg.toFixed(1));
              return acc;
            }, {})
          : termSnapshot.term;
      const average =
        selectedClassBundle.courses.reduce((sum, course) => sum + (grades[course] ?? 0), 0) /
        selectedClassBundle.courses.length;
      return { student, grades, average };
    });

    return rows
      .sort((a, b) => b.average - a.average)
      .map((row, index) => ({ ...row, rank: index + 1 }));
  }, [selectedClassBundle, selectedTerm, reportType]);

  const selectedStudentRow = classRows.find((row) => row.student.id === selectedStudentId) ?? null;
  const selectedStudentComment = useMemo(() => {
    if (!selectedStudentRow) return "";
    if (reportType === "Annual") {
      const comments = Object.values(selectedStudentRow.student.snapshots)
        .map((snapshot) => snapshot.comment)
        .filter(Boolean);
      return comments[0] ?? "Annual performance summary available after all term reports are finalized.";
    }
    return (
      selectedStudentRow.student.snapshots[selectedTerm]?.comment ??
      Object.values(selectedStudentRow.student.snapshots)[0]?.comment ??
      ""
    );
  }, [reportType, selectedStudentRow, selectedTerm]);

  const openStudentReport = (studentId: string) => {
    setSelectedStudentId(studentId);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setDetailOpen(true);
        setDetailVisible(true);
      }),
    );
  };

  const closeStudentReport = () => {
    setDetailVisible(false);
    setTimeout(() => setDetailOpen(false), 200);
  };

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Reports & Analytics"
        subtitle="Generate institution-wide academic reports and class-based student report cards with ranking and detailed learner profiles."
        breadcrumbs={["Academics", "Reports & Analytics"]}
        actions={
          <>
            <AcademicsActionButton icon={FileDown}>Generate Report</AcademicsActionButton>
            <AcademicsActionButton icon={Download} tone="dark">
              Export Package
            </AcademicsActionButton>
          </>
        }
      />

      {!detailOpen ? (
        <>
          <section className="space-y-4">
            <SketchCard className="rounded-xl bg-white p-4">
              <div className="mb-2 flex items-center gap-2">
                <BarChart3 size={14} className="text-[#406AAF]" />
                <h3 className="atlas-font text-sm font-black text-[#1A1020]">Academic Reports Library</h3>
              </div>
              <div className="space-y-2.5">
                {academicReports.map((report) => (
                  <div key={report.name} className="rounded-lg border border-zinc-200/80 bg-zinc-50/70 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="body-font text-xs font-semibold text-[#1A1020]">{report.name}</p>
                      <span className="body-font text-[11px] text-zinc-400">{report.format}</span>
                    </div>
                    <p className="mt-1 body-font text-[11px] text-zinc-500">{report.scope}</p>
                    <AcademicsStatusBadge tone={statusTone(report.status)} className="mt-2 px-2 py-0.75 text-[10px]">
                      {report.status}
                    </AcademicsStatusBadge>
                  </div>
                ))}
              </div>
            </SketchCard>

            <SketchCard className="rounded-xl bg-white p-0">
              <div className="border-b border-zinc-100 px-4 py-3">
                <h3 className="atlas-font text-sm font-black text-[#1A1020]">Class Report Register</h3>
                <p className="body-font mt-1 text-xs text-zinc-500">
                  Student list with position ranking per class.
                </p>
              </div>

              <div className="grid gap-2 border-b border-zinc-100 bg-[#F8FAFD] p-3 md:grid-cols-[1.3fr_1fr_1fr]">
                <div className="space-y-1.5">
                  <input
                    value={classQuery}
                    onChange={(e) => setClassQuery(e.target.value)}
                    placeholder="Search class..."
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700 outline-none focus:border-[#406AAF]"
                  />
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700"
                  >
                    {filteredClassOptions.map((classLevel) => (
                      <option key={classLevel}>{classLevel}</option>
                    ))}
                  </select>
                </div>
                <select
                  value={selectedTerm}
                  onChange={(e) => setSelectedTerm(e.target.value)}
                  disabled={reportType === "Annual"}
                  className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700"
                >
                  {termOptions.map((term) => (
                    <option key={term}>{term}</option>
                  ))}
                </select>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value as ReportType)}
                  className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700"
                >
                  <option>Term</option>
                  <option>Annual</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-180 body-font text-xs">
                  <thead>
                    <tr className="text-left text-zinc-400">
                      <th className="px-4 py-3 font-medium">Student ID</th>
                      <th className="px-4 py-3 font-medium">Student Name</th>
                      <th className="px-4 py-3 font-medium">Average</th>
                      <th className="px-4 py-3 font-medium">Position</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classRows.map((row) => (
                      <tr
                        key={row.student.id}
                        onClick={() => openStudentReport(row.student.id)}
                        className="cursor-pointer border-t border-zinc-100 text-[#1A1020] transition-colors hover:bg-zinc-50"
                      >
                        <td className="px-4 py-3 font-semibold">{row.student.id}</td>
                        <td className="px-4 py-3">{row.student.name}</td>
                        <td className="px-4 py-3 font-semibold">{row.average.toFixed(1)}%</td>
                        <td className="px-4 py-3">
                          <AcademicsStatusBadge tone={row.rank <= 3 ? "success" : "neutral"}>
                            {row.rank}
                          </AcademicsStatusBadge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SketchCard>
          </section>
        </>
      ) : null}

      {detailOpen && selectedStudentRow ? (
        <section
          className={`space-y-4 rounded-2xl bg-white p-5 sm:p-6 transition-all duration-200 ease-out ${
            detailVisible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <SketchCard className="rounded-xl bg-white p-4">
            <div className="mb-3">
              <button
                onClick={closeStudentReport}
                className="inline-flex items-center gap-1 body-font text-xs font-semibold text-zinc-400 transition-colors hover:text-[#1A1020]"
              >
                <ChevronLeft size={13} />
                Back to class report register
              </button>
            </div>

            <div className="grid gap-3 border-b border-zinc-200/80 pb-3 md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-center">
              <div>
                <h3 className="atlas-font text-sm font-black text-[#1A1020]">Detailed Report Card</h3>
                <p className="body-font mt-1 text-xs text-zinc-500">
                  {selectedStudentRow.student.name} · {selectedStudentRow.student.id} · {selectedClass}
                </p>
              </div>
              <select
                value={selectedTerm}
                onChange={(e) => setSelectedTerm(e.target.value)}
                disabled={reportType === "Annual"}
                className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700"
              >
                {termOptions.map((term) => (
                  <option key={term}>{term}</option>
                ))}
              </select>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value as ReportType)}
                className="rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700"
              >
                <option>Term</option>
                <option>Annual</option>
              </select>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-zinc-50 p-3">
                <p className="body-font text-[11px] text-zinc-400">Average</p>
                <p className="atlas-font mt-1 text-xl font-black text-[#1A1020]">{selectedStudentRow.average.toFixed(1)}%</p>
              </div>
              <div className="rounded-lg bg-zinc-50 p-3">
                <p className="body-font text-[11px] text-zinc-400">Rank</p>
                <p className="atlas-font mt-1 text-xl font-black text-[#1A1020]">#{selectedStudentRow.rank}</p>
              </div>
              <div className="rounded-lg bg-zinc-50 p-3">
                <p className="body-font text-[11px] text-zinc-400">Report Type</p>
                <p className="atlas-font mt-1 text-xl font-black text-[#1A1020]">{reportType}</p>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-180 body-font text-xs">
                <thead>
                  <tr className="text-left text-zinc-400">
                    <th className="px-3 py-2 font-medium">Course</th>
                    <th className="px-3 py-2 font-medium">Grade</th>
                    <th className="px-3 py-2 font-medium">Band</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedClassBundle.courses.map((course) => {
                    const score = selectedStudentRow.grades[course] ?? 0;
                    const band = score >= 80 ? "Excellent" : score >= 70 ? "Good" : score >= 60 ? "Fair" : "Needs support";
                    return (
                      <tr key={course} className="border-t border-zinc-100">
                        <td className="px-3 py-2 text-[#1A1020]">{course}</td>
                        <td className="px-3 py-2 font-semibold text-[#1A1020]">{score}</td>
                        <td className="px-3 py-2 text-zinc-500">{band}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
              <p className="body-font text-[11px] text-zinc-400">Teacher Comment</p>
              <p className="body-font mt-1 text-xs text-zinc-700">{selectedStudentComment}</p>
            </div>

            <div className="mt-3 flex justify-end gap-2">
              <button className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-700">
                <FileSpreadsheet size={12} />
                Export XLSX
              </button>
              <button className="inline-flex items-center gap-1 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white">
                <Download size={12} />
                Export PDF
              </button>
            </div>
          </SketchCard>
        </section>
      ) : null}
    </div>
  );
}
