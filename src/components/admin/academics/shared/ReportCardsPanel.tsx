"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  FileText,
  Search,
  ChevronRight,
  Eye,
  Send,
  X,
  User,
  ArrowLeft,
  CheckCheck,
  GraduationCap,
  LayoutGrid,
  ChevronDown,
  Download,
  Printer,
} from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import { cn } from "@/lib/utils";
import AcademicsSectionHeader from "./AcademicsSectionHeader";
import GradeLevelPills from "./GradeLevelPills";
import { getGrades, getSections, type Grade, type Section } from "@/lib/classrooms";
import { api } from "@/lib/api";

// ─── Types ───────────────────────────────────────────────────────────────────

type MatchStatus = "matched" | "unmatched";
type TermCode = "T1" | "T2" | "T3";
type ReportType = "full" | "interim";
type TermKey = `${TermCode}-${ReportType}`;
type ReportStatus = "published" | "missing";
type Step = "upload" | "index" | "review" | "publish";
type OverviewFilter = "all" | "missing";

type UploadedFile = {
  id: string;
  fileName: string;
  size: string;
  status: MatchStatus;
  suggestedStudent?: { id: string; name: string };
  confidence: number;
  reviewed: boolean;
  flagged: boolean;
  fileUrl?: string; // the stored PDF, for a legit review preview
};

type RosterStudent = { id: string; name: string; uuid?: string };



const TERMS: TermCode[] = ["T1", "T2", "T3"];
const TERM_LABELS: Record<TermCode, string> = {
  T1: "Term 1",
  T2: "Term 2",
  T3: "Term 3",
};

const STEPS: { id: Step; label: string; desc: string }[] = [
  { id: "upload", label: "Upload", desc: "Add PDF files" },
  { id: "index", label: "Index", desc: "Match to students" },
  { id: "review", label: "Review", desc: "Preview & approve" },
  { id: "publish", label: "Publish", desc: "Send to parents" },
];
const STEP_ORDER: Step[] = ["upload", "index", "review", "publish"];

// ─── Sub-components ───────────────────────────────────────────────────────────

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
      className={cn(
        "inline-flex flex-col items-center rounded-xl border px-3.5 py-2 body-font text-sm font-semibold transition-colors focus:outline-none",
        active
          ? "border-[#427AB5] bg-[#427AB5] text-white"
          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50",
      )}
    >
      <span>{label}</span>
      {sublabel && (
        <span
          className={cn(
            "text-[10px] font-normal mt-0.5",
            active ? "text-zinc-300" : "text-zinc-400",
          )}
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

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ReportCardsPanel() {
  // ── Classroom selector (Grade → Section, same pattern as attendance/discipline)
  const [grades, setGrades] = useState<Grade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [isLoadingTree, setIsLoadingTree] = useState(true);
  const [selectedGradeId, setSelectedGradeId] = useState<string | null>(null);
  const [selectedClassroomId, setSelectedClassroomId] = useState<string>("");

  // ── Real roster from API
  const [roster, setRoster] = useState<RosterStudent[]>([]);
  const [isLoadingRoster, setIsLoadingRoster] = useState(false);

  // Workflow
  const [showWorkflow, setShowWorkflow] = useState(false);
  const [step, setStep] = useState<Step>("upload");

  // Upload term + type (pill selectors)
  const [termCode, setTermCode] = useState<TermCode>("T1");
  const [reportType, setReportType] = useState<ReportType>("full");

  // Overview
  const [showOverview, setShowOverview] = useState(false);
  const [overviewFilter, setOverviewFilter] = useState<OverviewFilter>("all");

  // Published viewer
  const [viewingPublishedKey, setViewingPublishedKey] =
    useState<TermKey | null>(null);
  const [previewPublishedStudent, setPreviewPublishedStudent] =
    useState<RosterStudent | null>(null);

  // File + review state
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [previewFile, setPreviewFile] = useState<UploadedFile | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Backend term key for this batch, e.g. "T1-full".
  const backendTerm = `${termCode}-${reportType}`;

  // Real published-status per section, built from actual report cards
  // (replaces the old mock REPORT_CARD_STATUS). Shape: sectionId → { termKey → status }.
  const [statusMap, setStatusMap] = useState<
    Record<string, Partial<Record<TermKey, ReportStatus>>>
  >({});
  // Published PDF URL per student per term, for the legit preview pane.
  const [cardUrls, setCardUrls] = useState<
    Record<string, Partial<Record<TermKey, string>>>
  >({});

  const loadReportStatus = useCallback(async () => {
    try {
      type Row = {
        studentId: string;
        term: string;
        status: string;
        sectionId: string | null;
        fileUrl: string | null;
      };
      const res = await api.get<Row[]>("/academics/report-cards", {
        limit: 500,
      }); // 500 is the API's max
      // Be tolerant of both a bare array and an enveloped { data: [...] } body.
      const payload = res.data as unknown;
      const cards: Row[] = Array.isArray(payload)
        ? (payload as Row[])
        : ((payload as { data?: unknown })?.data as Row[]) ?? [];
      const map: Record<string, Partial<Record<TermKey, ReportStatus>>> = {};
      const urls: Record<string, Partial<Record<TermKey, string>>> = {};
      for (const c of cards) {
        if (c.status !== "PUBLISHED") continue;
        if (c.sectionId) (map[c.sectionId] ??= {})[c.term as TermKey] = "published";
        if (c.fileUrl) (urls[c.studentId] ??= {})[c.term as TermKey] = c.fileUrl;
      }
      setStatusMap(map);
      setCardUrls(urls);
    } catch {
      setStatusMap({});
      setCardUrls({});
    }
  }, []);

  useEffect(() => {
    void loadReportStatus();
  }, [loadReportStatus]);

  // Index step
  const [manualAssignments, setManualAssignments] = useState<
    Record<string, string>
  >({});
  const [studentFileTarget, setStudentFileTarget] = useState<string | null>(
    null,
  );
  const [fileStudentTarget, setFileStudentTarget] = useState<string | null>(
    null,
  );
  const [assignSearch, setAssignSearch] = useState("");

  // ── Load grades on mount ────────────────────────────────────────────────────
  useEffect(() => {
    getGrades()
      .then((res) => setGrades(res.items ?? []))
      .catch(() => setGrades([]))
      .finally(() => setIsLoadingTree(false));
  }, []);

  // ── Load sections when grade changes ────────────────────────────────────────
  useEffect(() => {
    if (!selectedGradeId) {
      setSections([]);
      return;
    }
    getSections(selectedGradeId)
      .then((res) => {
        const items = res.items ?? [];
        setSections(items);
        if (items.length === 1) setSelectedClassroomId(items[0].id);
      })
      .catch(() => setSections([]));
  }, [selectedGradeId]);

  // ── Load students when classroom changes ────────────────────────────────────
  useEffect(() => {
    if (!selectedClassroomId) {
      setRoster([]);
      return;
    }
    setIsLoadingRoster(true);
    api
      .get<any>("/students", { sectionId: selectedClassroomId, page: 1, limit: 500 })
      .then((res) => {
        const result = (res as unknown as { data: any }).data ?? {};
        const items: any[] = result.items ?? (Array.isArray(result) ? result : []);
        setRoster(
          items.map((s: any) => ({
            id: s.studentId ?? s.id,
            uuid: s.id, // the DB uuid that report cards are keyed by
            name: `${s.firstName} ${s.lastName}`,
          })),
        );
      })
      .catch(() => setRoster([]))
      .finally(() => setIsLoadingRoster(false));
  }, [selectedClassroomId]);

  // ── Derived ────────────────────────────────────────────────────────────────
  const selectedGradeObj = grades.find((g) => g.id === selectedGradeId);
  const selectedClassroomObj = sections.find((s) => s.id === selectedClassroomId);

  const classStatus = statusMap[selectedClassroomId] ?? {};
  const termLabel = `${TERM_LABELS[termCode]} · ${reportType === "full" ? "Full Report" : "Interim"} · 2026`;
  const confirmed = files.filter(
    (f) => f.status === "matched" && f.confidence === 100,
  );

  // ── Handlers ───────────────────────────────────────────────────────────────
  function handleGradeSelect(grade: Grade) {
    if (selectedGradeId === grade.id) return;
    setSelectedGradeId(grade.id);
    setSelectedClassroomId("");
    setSections([]);
    setShowWorkflow(false);
  }
  function clearSelection() {
    setSelectedGradeId(null);
    setSelectedClassroomId("");
    setSections([]);
    setShowWorkflow(false);
  }

  function startUpload(term: TermCode, type: ReportType) {
    setTermCode(term);
    setReportType(type);
    setManualAssignments({});
    setStudentFileTarget(null);
    setFileStudentTarget(null);
    setFiles([]);
    setStep("upload");
    setShowWorkflow(true);
  }

  function formatBytes(bytes: number): string {
    if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
    if (bytes >= 1_000) return `${Math.round(bytes / 1_000)} KB`;
    return `${bytes} B`;
  }

  // Upload each dropped/selected PDF to the backend, which stores it in
  // Supabase and matches it to a student by filename. Results feed the
  // Index/Review steps.
  async function handleFilesSelected(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const pdfs = Array.from(fileList).filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"),
    );
    if (pdfs.length === 0) return;
    setIsUploading(true);
    try {
      for (const file of pdfs) {
        const form = new FormData();
        form.append("file", file);
        form.append("term", backendTerm);
        try {
          const res = await api.post<{
            matched: boolean;
            filename: string;
            studentId: string | null;
            studentName: string | null;
            reportCard?: { id: string; fileUrl?: string | null };
          }>("/academics/report-cards/upload", form);
          const r = res.data;
          setFiles((prev) => [
            ...prev.filter((f) => f.fileName !== file.name),
            {
              id: r.reportCard?.id ?? `${file.name}-${Date.now()}`,
              fileName: r.filename ?? file.name,
              size: formatBytes(file.size),
              status: r.matched ? "matched" : "unmatched",
              suggestedStudent:
                r.matched && r.studentId
                  ? { id: r.studentId, name: r.studentName ?? "Student" }
                  : undefined,
              confidence: r.matched ? 100 : 0,
              reviewed: false,
              flagged: !r.matched,
              fileUrl: r.reportCard?.fileUrl ?? undefined,
            },
          ]);
        } catch {
          // Surface a failed upload as an unmatched row so the admin notices.
          setFiles((prev) => [
            ...prev.filter((f) => f.fileName !== file.name),
            {
              id: `${file.name}-err-${Date.now()}`,
              fileName: file.name,
              size: formatBytes(file.size),
              status: "unmatched",
              confidence: 0,
              reviewed: false,
              flagged: true,
            },
          ]);
        }
      }
    } finally {
      setIsUploading(false);
    }
  }

  // Publish all uploaded (DRAFT) report cards for this batch's term.
  async function handlePublish() {
    setIsPublishing(true);
    try {
      await api.post("/academics/report-cards/publish", { term: backendTerm });
      await loadReportStatus(); // reflect the newly published cards in the overview
      setShowWorkflow(false);
      setStep("upload");
      setFiles([]);
    } catch {
      // Leave the wizard open so the admin can retry.
    } finally {
      setIsPublishing(false);
    }
  }

  function markReviewed(id: string) {
    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, reviewed: true } : f)),
    );
  }
  function toggleFlagged(id: string) {
    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, flagged: !f.flagged } : f)),
    );
  }

  const stepIdx = STEP_ORDER.indexOf(step);

  // ── Overview derived data ────────────────────────────────────────────────
  const ALL_TERM_KEYS: TermKey[] = [
    "T1-full",
    "T1-interim",
    "T2-full",
    "T2-interim",
    "T3-full",
    "T3-interim",
  ];

  const overviewRows = sections.map((room) => {
    const status = statusMap[room.id] ?? {};
    const publishedCount = ALL_TERM_KEYS.filter(
      (k) => status[k] === "published",
    ).length;
    return {
      room: { ...room, name: room.name, teacher: (room as any).teacherName ?? "—" },
      publishedCount,
      missingCount: ALL_TERM_KEYS.length - publishedCount,
    };
  });

  const classroomsWithMissing = overviewRows.filter((r) => r.missingCount > 0);
  const filteredOverviewRows =
    overviewFilter === "missing" ? classroomsWithMissing : overviewRows;

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Report Cards"
        subtitle="Manage report card uploads, review status, and publish to parents."
        breadcrumbs={["Academics", "Report Cards"]}
        actions={
          <>
            <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
              <Download size={13} /> Export
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
              <Printer size={13} /> Print
            </button>
          </>
        }
      />
      {/* ── School-wide overview ─────────────────────────────────────────────── */}
      <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
        <button
          onClick={() => setShowOverview((v) => !v)}
          className="w-full flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <LayoutGrid size={14} className="text-zinc-400" />
            <p className="body-font text-xs font-semibold text-zinc-500 uppercase tracking-wide">
              School-wide Overview
            </p>
            {classroomsWithMissing.length > 0 && (
              <span className="body-font text-[10px] font-semibold bg-amber-50 border border-amber-200 text-amber-700 rounded-full px-2 py-0.5">
                {classroomsWithMissing.length} with missing
              </span>
            )}
          </div>
          <ChevronDown
            size={14}
            className={cn(
              "text-zinc-400 transition-transform",
              showOverview && "rotate-180",
            )}
          />
        </button>

        {showOverview && (
          <div className="mt-4">
            {/* Filter tabs */}
            <div className="flex gap-1.5 mb-3">
              {(["all", "missing"] as OverviewFilter[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setOverviewFilter(f)}
                  className={cn(
                    "body-font text-[11px] font-semibold rounded-lg px-3 py-1.5 transition-colors",
                    overviewFilter === f
                      ? "bg-[#1A1020] text-white"
                      : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200",
                  )}
                >
                  {f === "all" ? "All classes" : "Missing only"}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full body-font text-sm text-left">
                <thead>
                  <tr className="border-b border-zinc-100 text-zinc-400">
                    <th className="pb-2.5 pr-4 font-medium">Classroom</th>
                    <th className="pb-2.5 pr-4 font-medium">Level</th>
                    <th className="pb-2.5 pr-4 font-medium text-right">
                      Published
                    </th>
                    <th className="pb-2.5 pr-4 font-medium text-right">
                      Missing
                    </th>
                    <th className="pb-2.5 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {filteredOverviewRows.map(
                    ({ room, publishedCount, missingCount }) => (
                      <tr
                        key={room.id}
                        className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors"
                      >
                        <td className="py-2.5 pr-4">
                          <p className="body-font text-xs font-semibold text-[#1A1020]">
                            {room.name}
                          </p>
                          <p className="body-font text-[10px] text-zinc-400">
                            {room.teacher}
                          </p>
                        </td>
                        <td className="py-2.5 pr-4">
                          <span className="body-font text-[11px] text-zinc-500">
                            {grades.find((g) => g.id === room.gradeId)?.name ?? room.gradeId}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 text-right">
                          <span
                            className={cn(
                              "body-font text-xs font-semibold",
                              publishedCount === 6
                                ? "text-emerald-600"
                                : "text-zinc-600",
                            )}
                          >
                            {publishedCount}
                            <span className="text-zinc-300 font-normal">
                              /6
                            </span>
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 text-right">
                          {missingCount > 0 ? (
                            <span className="body-font text-xs font-semibold text-amber-600">
                              {missingCount}
                            </span>
                          ) : (
                            <span className="body-font text-xs text-zinc-300">
                              —
                            </span>
                          )}
                        </td>
                        <td className="py-2.5">
                          <button
                            onClick={() => {
                              setSelectedGradeId(room.gradeId);
                              setSelectedClassroomId(room.id);
                              setShowWorkflow(false);
                              setShowOverview(false);
                            }}
                            className="body-font text-[11px] font-semibold text-zinc-500 border border-zinc-200 rounded-lg px-2.5 py-1 hover:bg-zinc-50 transition-colors"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ),
                  )}
                  {filteredOverviewRows.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-6 text-center body-font text-xs text-zinc-400"
                      >
                        All classrooms have complete report cards.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </SketchCard>

      {/* ── Classroom selector ──────────────────────────────────────────────── */}
      <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
        <div className="flex items-center justify-between mb-4">
          <p className="body-font text-xs font-semibold text-zinc-500 uppercase tracking-wide">
            Select Classroom
          </p>
          {selectedGradeId && (
            <button
              onClick={clearSelection}
              className="inline-flex items-center gap-1 body-font text-xs text-zinc-400 hover:text-zinc-600"
            >
              <X size={11} /> Clear
            </button>
          )}
        </div>
        {isLoadingTree ? (
          <p className="body-font text-xs text-zinc-400">Loading...</p>
        ) : (
          <div className="space-y-3">
            {grades.length > 0 && (
              <GradeLevelPills
                grades={grades}
                value={selectedGradeId ?? ""}
                onChange={(id) => {
                  const g = grades.find((x) => x.id === id);
                  if (g) handleGradeSelect(g);
                }}
              />
            )}
            {selectedGradeId && sections.length > 1 && (
              <SelectorRow label="Class">
                {sections.map((room) => (
                  <PillButton
                    key={room.id}
                    label={room.name}
                    active={selectedClassroomId === room.id}
                    onClick={() => {
                      setSelectedClassroomId(room.id);
                      setShowWorkflow(false);
                    }}
                  />
                ))}
              </SelectorRow>
            )}
            {selectedClassroomObj && (
              <div className="mt-1 flex items-center gap-2 rounded-xl bg-zinc-50 border border-zinc-100 px-3 py-2">
                <span className="body-font text-xs text-zinc-500">Viewing:</span>
                <span className="body-font text-xs font-semibold text-[#1A1020]">
                  {selectedGradeObj?.name ?? ""} {selectedClassroomObj.name}
                </span>
                <span className="body-font text-xs text-zinc-400">·</span>
                <span className="body-font text-xs text-zinc-500">
                  {(selectedClassroomObj as any).teacherName ?? "—"}
                </span>
                <span className="body-font text-xs text-zinc-400">·</span>
                <span className="body-font text-xs text-zinc-500">
                  {isLoadingRoster ? "Loading..." : `${roster.length} students`}
                </span>
              </div>
            )}
          </div>
        )}
      </SketchCard>

      {/* ── No classroom selected placeholder ──────────────────────────────── */}
      {!selectedClassroomId && (
        <SketchCard className="rounded-xl bg-white border border-zinc-200/70 p-10">
          <div className="flex flex-col items-center justify-center text-center">
            <GraduationCap size={22} className="text-zinc-300 mb-3" />
            <p className="body-font text-sm font-semibold text-zinc-600">
              Select a classroom to view report card status
            </p>
            <p className="body-font text-xs text-zinc-400 mt-1">
              {!selectedGradeId
                ? "Pick a grade above to get started."
                : "Choose a section."}
            </p>
          </div>
        </SketchCard>
      )}

      {/* ── Per-classroom status overview ───────────────────────────────────── */}
      {selectedClassroomId && !showWorkflow && (
        <>
          <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="atlas-font text-base font-black text-[#1A1020]">
                  Report Cards · {selectedClassroomObj?.name}
                </p>
                <p className="body-font text-xs text-zinc-400 mt-0.5">
                  2025–2026 Academic Year
                </p>
              </div>
            </div>

            {/* Term/type status grid */}
            <div className="overflow-x-auto">
              <table className="w-full body-font text-sm text-left">
                <thead>
                  <tr className="border-b border-zinc-100 text-zinc-400">
                    <th className="pb-3 pr-6 font-medium w-24">Term</th>
                    <th className="pb-3 pr-6 font-medium">Full Report</th>
                    <th className="pb-3 pr-6 font-medium">Interim</th>
                    <th className="pb-3 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {TERMS.map((term) => {
                    const fullKey: TermKey = `${term}-full`;
                    const interimKey: TermKey = `${term}-interim`;
                    const fullStatus = classStatus[fullKey] ?? "missing";
                    const interimStatus = classStatus[interimKey] ?? "missing";
                    return (
                      <tr key={term} className="border-t border-zinc-100">
                        <td className="py-3 pr-6">
                          <span className="body-font text-sm font-semibold text-[#1A1020]">
                            {TERM_LABELS[term]}
                          </span>
                        </td>
                        <td className="py-3 pr-6">
                          {fullStatus === "published" ? (
                            <span className="inline-flex items-center gap-1 body-font text-[11px] font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700 rounded-full px-2.5 py-1">
                              <CheckCircle2 size={10} /> Published
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 body-font text-[11px] font-semibold border border-zinc-200 bg-zinc-50 text-zinc-400 rounded-full px-2.5 py-1">
                              <AlertCircle size={10} /> Not uploaded
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-6">
                          {interimStatus === "published" ? (
                            <span className="inline-flex items-center gap-1 body-font text-[11px] font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700 rounded-full px-2.5 py-1">
                              <CheckCircle2 size={10} /> Published
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 body-font text-[11px] font-semibold border border-zinc-200 bg-zinc-50 text-zinc-400 rounded-full px-2.5 py-1">
                              <AlertCircle size={10} /> Not uploaded
                            </span>
                          )}
                        </td>
                        <td className="py-3">
                          <div className="flex gap-2">
                            {fullStatus === "published" && (
                              <button
                                onClick={() => {
                                  const key: TermKey = `${term}-full`;
                                  setViewingPublishedKey(
                                    viewingPublishedKey === key ? null : key,
                                  );
                                  setPreviewPublishedStudent(null);
                                }}
                                className={cn(
                                  "body-font text-[11px] font-semibold border rounded-lg px-2.5 py-1.5 transition-colors inline-flex items-center gap-1",
                                  viewingPublishedKey === `${term}-full`
                                    ? "bg-[#1A1020] text-white border-[#1A1020]"
                                    : "text-zinc-500 border-zinc-200 hover:bg-zinc-50",
                                )}
                              >
                                <Eye size={11} /> View Full
                              </button>
                            )}
                            {interimStatus === "published" && (
                              <button
                                onClick={() => {
                                  const key: TermKey = `${term}-interim`;
                                  setViewingPublishedKey(
                                    viewingPublishedKey === key ? null : key,
                                  );
                                  setPreviewPublishedStudent(null);
                                }}
                                className={cn(
                                  "body-font text-[11px] font-semibold border rounded-lg px-2.5 py-1.5 transition-colors inline-flex items-center gap-1",
                                  viewingPublishedKey === `${term}-interim`
                                    ? "bg-[#1A1020] text-white border-[#1A1020]"
                                    : "text-zinc-500 border-zinc-200 hover:bg-zinc-50",
                                )}
                              >
                                <Eye size={11} /> View Interim
                              </button>
                            )}
                            {fullStatus === "missing" && (
                              <button
                                onClick={() => startUpload(term, "full")}
                                className="body-font text-[11px] font-semibold text-[#1A1020] border border-zinc-200 rounded-lg px-2.5 py-1.5 hover:bg-zinc-50 transition-colors inline-flex items-center gap-1"
                              >
                                <UploadCloud size={11} /> Upload Full
                              </button>
                            )}
                            {interimStatus === "missing" && (
                              <button
                                onClick={() => startUpload(term, "interim")}
                                className="body-font text-[11px] font-semibold text-zinc-500 border border-zinc-200 rounded-lg px-2.5 py-1.5 hover:bg-zinc-50 transition-colors inline-flex items-center gap-1"
                              >
                                <UploadCloud size={11} /> Upload Interim
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </SketchCard>

          {/* ── Published report cards viewer ────────────────────────────────── */}
          {viewingPublishedKey &&
            (() => {
              const [tCode, rType] = viewingPublishedKey.split("-") as [
                TermCode,
                ReportType,
              ];
              const viewLabel = `${TERM_LABELS[tCode]} · ${rType === "full" ? "Full Report" : "Interim"} · 2026`;
              return (
                <div className="flex gap-4 h-[78vh] min-h-[560px]">
                  {/* Student list */}
                  <SketchCard className="bg-white border border-zinc-200/70 rounded-lg w-64 shrink-0 flex flex-col overflow-hidden p-0">
                    <div className="px-4 py-3 border-b border-zinc-100 shrink-0">
                      <p className="atlas-font text-sm font-black text-[#1A1020]">
                        {selectedClassroomObj?.name}
                      </p>
                      <p className="body-font text-[11px] text-zinc-400 mt-0.5">
                        {viewLabel}
                      </p>
                    </div>
                    <div className="flex-1 overflow-y-auto py-2">
                      {roster.map((student) => (
                        <button
                          key={student.id}
                          onClick={() => setPreviewPublishedStudent(student)}
                          className={cn(
                            "w-full text-left px-4 py-3 flex items-center gap-2.5 transition-colors",
                            previewPublishedStudent?.id === student.id
                              ? "bg-zinc-50"
                              : "hover:bg-zinc-50",
                          )}
                        >
                          <div className="w-6 h-6 rounded-full bg-zinc-100 flex items-center justify-center shrink-0">
                            <User size={11} className="text-zinc-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="body-font text-xs font-semibold text-zinc-700 truncate">
                              {student.name}
                            </p>
                            <code className="body-font text-[10px] font-mono text-zinc-400">
                              {student.id}
                            </code>
                          </div>
                          {previewPublishedStudent?.id === student.id && (
                            <div className="w-1.5 h-1.5 rounded-full bg-[#427AB5] shrink-0" />
                          )}
                        </button>
                      ))}
                    </div>
                  </SketchCard>

                  {/* Preview pane */}
                  <SketchCard className="bg-white border border-zinc-200/70 rounded-lg flex-1 flex flex-col overflow-hidden p-0">
                    {previewPublishedStudent ? (
                      <>
                        <div className="px-5 py-3 border-b border-zinc-100 flex items-center justify-between shrink-0">
                          <div>
                            <p className="body-font text-sm font-semibold text-[#1A1020]">
                              {previewPublishedStudent.name}
                            </p>
                            <p className="body-font text-[10px] text-zinc-400">
                              {viewLabel}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 body-font text-[11px] font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700 rounded-full px-2.5 py-1">
                            <CheckCircle2 size={10} /> Published
                          </span>
                        </div>
                        <div className="flex-1 overflow-hidden bg-zinc-100 flex flex-col">
                          {(() => {
                            const url =
                              cardUrls[
                                previewPublishedStudent.uuid ??
                                  previewPublishedStudent.id
                              ]?.[viewingPublishedKey];
                            if (!url) {
                              return (
                                <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                                  <AlertCircle size={24} className="text-zinc-300 mb-3" />
                                  <p className="body-font text-sm font-semibold text-zinc-500">
                                    No report card for this student
                                  </p>
                                  <p className="body-font text-xs text-zinc-400 mt-1">
                                    Nothing published for {viewLabel}
                                  </p>
                                </div>
                              );
                            }
                            return (
                              <>
                                <div className="px-4 py-2 border-b border-zinc-200 bg-white flex justify-end shrink-0">
                                  <a
                                    href={url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 body-font text-[11px] font-semibold text-[#406AAF] border border-[#CFE1F7] bg-[#EEF4FB] rounded-lg px-3 py-1.5 hover:bg-[#d4e8f8] transition-colors"
                                  >
                                    <Eye size={12} /> Open in new tab
                                  </a>
                                </div>
                                <iframe
                                  src={url}
                                  title={`${previewPublishedStudent.name} — ${viewLabel}`}
                                  className="flex-1 w-full border-0"
                                />
                              </>
                            );
                          })()}
                        </div>
                      </>
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                        <Eye size={24} className="text-zinc-300 mb-3" />
                        <p className="body-font text-sm font-semibold text-zinc-500">
                          Select a student to preview
                        </p>
                        <p className="body-font text-xs text-zinc-400 mt-1">
                          Click any name on the left
                        </p>
                      </div>
                    )}
                  </SketchCard>
                </div>
              );
            })()}
        </>
      )}

      {/* ── Workflow (Upload → Index → Review → Publish) ────────────────────── */}
      {selectedClassroomId && showWorkflow && (
        <div className="space-y-5">
          {/* Context strip + back */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setShowWorkflow(false)}
                className="inline-flex items-center gap-1 body-font text-xs text-zinc-400 hover:text-zinc-700 transition-colors"
              >
                <ArrowLeft size={13} />
              </button>
              <span className="body-font text-xs text-zinc-400">·</span>
              <span className="body-font text-xs font-semibold text-[#1A1020]">
                {selectedClassroomObj?.name}
              </span>
              <span className="body-font text-xs text-zinc-400">·</span>
              <span className="body-font text-xs text-zinc-500">
                {termLabel}
              </span>
            </div>
          </div>

          {/* Stepper */}
          <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
            <div className="flex items-center">
              {STEPS.map(({ id, label, desc }, i) => {
                const done = STEP_ORDER.indexOf(id) < stepIdx;
                const active = id === step;
                return (
                  <div
                    key={id}
                    className="flex items-center flex-1 last:flex-none"
                  >
                    <button
                      onClick={() => setStep(id)}
                      className="flex items-center gap-3"
                    >
                      <div
                        className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center body-font text-xs font-bold shrink-0 transition-colors",
                          done
                            ? "bg-[#1f8e00] text-white"
                            : active
                              ? "border-2 border-[#427AB5] text-[#427AB5] bg-white"
                              : "bg-zinc-100 text-zinc-400",
                        )}
                      >
                        {done ? <CheckCheck size={13} /> : i + 1}
                      </div>
                      <div className="text-left hidden sm:block">
                        <p
                          className={cn(
                            "body-font text-xs font-semibold",
                            active
                              ? "text-[#1A1020]"
                              : done
                                ? "text-zinc-500"
                                : "text-zinc-300",
                          )}
                        >
                          {label}
                        </p>
                        <p
                          className={cn(
                            "body-font text-[10px]",
                            active ? "text-zinc-500" : "text-zinc-300",
                          )}
                        >
                          {desc}
                        </p>
                      </div>
                    </button>
                    {i < STEPS.length - 1 && (
                      <div
                        className={cn(
                          "flex-1 h-px mx-4",
                          STEP_ORDER.indexOf(id) < stepIdx
                            ? "bg-[#1A1020]"
                            : "bg-zinc-200",
                        )}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </SketchCard>

          {/* ── Step 1: Upload ──────────────────────────────────────────────── */}
          {step === "upload" && (
            <div className="space-y-4">
              <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                <p className="atlas-font text-base font-black text-[#1A1020] mb-4">
                  Upload Report Cards
                </p>

                {/* Term + type pill selectors */}
                <div className="flex flex-wrap gap-6 mb-5">
                  <div>
                    <p className="body-font text-xs text-zinc-500 mb-2">Term</p>
                    <div className="flex gap-2">
                      {TERMS.map((t) => (
                        <PillButton
                          key={t}
                          label={TERM_LABELS[t]}
                          active={termCode === t}
                          onClick={() => setTermCode(t)}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="body-font text-xs text-zinc-500 mb-2">Type</p>
                    <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden">
                      {(["full", "interim"] as ReportType[]).map((type) => (
                        <button
                          key={type}
                          onClick={() => setReportType(type)}
                          className={cn(
                            "px-4 py-2 body-font text-sm font-semibold transition-colors",
                            reportType === type
                              ? "bg-[#427AB5] text-white"
                              : "bg-white text-zinc-500 hover:bg-zinc-50",
                          )}
                        >
                          {type === "full" ? "Full Report" : "Interim"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Filename hint */}
                <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3">
                  <p className="body-font text-xs font-semibold text-blue-800 mb-1">
                    Required filename format
                  </p>
                  <code className="body-font text-xs text-blue-700 bg-blue-100 px-2 py-0.5 rounded font-mono">
                    {"{StudentID}_{Term}_{Year}.pdf"}
                  </code>
                  <p className="body-font text-[11px] text-blue-600 mt-1.5">
                    Example:{" "}
                    <span className="font-mono">st-p1a-01_T1_2026.pdf</span> —
                    enables exact, unambiguous matching.
                  </p>
                </div>

                {/* Drop zone */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    void handleFilesSelected(e.target.files);
                    e.target.value = "";
                  }}
                />
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    void handleFilesSelected(e.dataTransfer.files);
                  }}
                  className={cn(
                    "flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-12 text-center cursor-pointer transition-colors",
                    dragOver
                      ? "border-[#1A1020] bg-zinc-50"
                      : "border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50",
                  )}
                >
                  <UploadCloud
                    size={28}
                    className={cn(
                      "mb-3 transition-colors",
                      dragOver ? "text-[#1A1020]" : "text-zinc-400",
                    )}
                  />
                  <p className="body-font text-sm font-semibold text-zinc-700">
                    {isUploading ? "Uploading…" : "Drag & drop PDFs here"}
                  </p>
                  <p className="body-font text-xs text-zinc-400 mt-1">
                    or{" "}
                    <span className="text-[#1A1020] font-semibold underline underline-offset-2">
                      browse files
                    </span>
                  </p>
                  <p className="body-font text-[11px] text-zinc-300 mt-3">
                    PDF only · Up to 50 files at once
                  </p>
                </div>

                {/* Preview list */}
                <div className="mt-4 space-y-1.5">
                  {files
                    .filter(
                      (f) =>
                        f.suggestedStudent &&
                        roster.some((s) => s.id === f.suggestedStudent!.id),
                    )
                    .slice(0, 3)
                    .map((f) => (
                      <div
                        key={f.id}
                        className="flex items-center gap-3 rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2"
                      >
                        <FileText
                          size={14}
                          className="text-zinc-400 shrink-0"
                        />
                        <p className="body-font text-xs text-zinc-600 flex-1 truncate">
                          {f.fileName}
                        </p>
                        <span className="body-font text-[10px] text-zinc-400 shrink-0">
                          {f.size}
                        </span>
                        <CheckCircle2
                          size={14}
                          className="text-emerald-500 shrink-0"
                        />
                      </div>
                    ))}
                  <p className="body-font text-[11px] text-zinc-400 text-center pt-1">
                    {roster.length} students · {selectedClassroomObj?.name} ·{" "}
                    {termLabel}
                  </p>
                </div>
              </SketchCard>

              <div className="flex justify-end">
                <button
                  onClick={() => setStep("index")}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#427AB5] text-white px-5 py-2.5 body-font text-sm font-semibold hover:bg-sky-600 transition-colors"
                >
                  Continue to Index <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* ── Step 2: Index ───────────────────────────────────────────────── */}
          {step === "index" &&
            (() => {
              const classRoster = roster;
              const studentMatches = classRoster.map((student) => {
                const autoFile = files.find((f) =>
                  f.fileName.startsWith(student.id + "_"),
                );
                const manualFileId = manualAssignments[student.id];
                const manualFile = files.find((f) => f.id === manualFileId);
                const assignedFile = manualFile ?? autoFile ?? null;
                return { ...student, assignedFile, isManual: !!manualFile };
              });
              const assignedFileIds = new Set(
                studentMatches
                  .filter((s) => s.assignedFile)
                  .map((s) => s.assignedFile!.id),
              );
              const unmatchedFiles = files.filter(
                (f) => !assignedFileIds.has(f.id),
              );
              const studentsWithoutFiles = studentMatches.filter(
                (s) => !s.assignedFile,
              );
              const missingCount = studentsWithoutFiles.length;

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <SketchCard className="rounded-xl bg-white p-4">
                      <p className="body-font text-xs text-zinc-400">Matched</p>
                      <p className="atlas-font mt-1 text-2xl font-black text-emerald-700">
                        {studentMatches.filter((s) => s.assignedFile).length}
                      </p>
                    </SketchCard>
                    <SketchCard className="rounded-xl bg-white p-4">
                      <p className="body-font text-xs text-zinc-400">
                        Missing file
                      </p>
                      <p className="atlas-font mt-1 text-2xl font-black text-amber-700">
                        {missingCount}
                      </p>
                    </SketchCard>
                    <SketchCard className="rounded-xl bg-white p-4">
                      <p className="body-font text-xs text-zinc-400">
                        Unrecognised files
                      </p>
                      <p className="atlas-font mt-1 text-2xl font-black text-rose-700">
                        {unmatchedFiles.length}
                      </p>
                    </SketchCard>
                  </div>

                  <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                    <div className="mb-4">
                      <p className="atlas-font text-base font-black text-[#1A1020]">
                        {selectedClassroomObj?.name} · Student Roster
                      </p>
                      <p className="body-font text-xs text-zinc-400 mt-0.5">
                        {termLabel} · {classRoster.length} students
                      </p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full body-font text-sm text-left">
                        <thead>
                          <tr className="text-zinc-400 border-b border-zinc-100">
                            <th className="pb-2.5 pr-4 font-medium">Student</th>
                            <th className="pb-2.5 pr-4 font-medium w-40">
                              Student ID
                            </th>
                            <th className="pb-2.5 pr-4 font-medium">
                              Matched File
                            </th>
                            <th className="pb-2.5 pr-4 font-medium w-28">
                              Status
                            </th>
                            <th className="pb-2.5 font-medium w-20" />
                          </tr>
                        </thead>
                        <tbody>
                          {studentMatches.map((s) => (
                            <tr
                              key={s.id}
                              className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors"
                            >
                              <td className="py-3 pr-4">
                                <div className="flex items-center gap-2">
                                  <div className="w-6 h-6 rounded-full bg-zinc-100 flex items-center justify-center shrink-0">
                                    <User size={11} className="text-zinc-500" />
                                  </div>
                                  <p className="body-font text-xs font-semibold text-[#1A1020]">
                                    {s.name}
                                  </p>
                                </div>
                              </td>
                              <td className="py-3 pr-4">
                                <code className="body-font text-[11px] font-mono bg-zinc-100 text-zinc-600 px-2 py-0.5 rounded">
                                  {s.id}
                                </code>
                              </td>
                              <td className="py-3 pr-4">
                                {s.assignedFile ? (
                                  <div className="flex items-center gap-1.5">
                                    <FileText
                                      size={12}
                                      className="text-zinc-400 shrink-0"
                                    />
                                    <span className="body-font text-xs text-zinc-600 truncate max-w-48">
                                      {s.assignedFile.fileName}
                                    </span>
                                    {s.isManual && (
                                      <span className="body-font text-[9px] font-bold text-blue-600 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded-full shrink-0">
                                        manual
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="body-font text-xs text-zinc-300 italic">
                                    No file
                                  </span>
                                )}
                              </td>
                              <td className="py-3 pr-4">
                                {s.assignedFile ? (
                                  <span className="inline-flex items-center gap-1 body-font text-[10px] font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700 rounded-full px-2 py-0.5">
                                    <CheckCircle2 size={9} /> Matched
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 body-font text-[10px] font-semibold border border-amber-200 bg-amber-50 text-amber-700 rounded-full px-2 py-0.5">
                                    <AlertCircle size={9} /> Missing
                                  </span>
                                )}
                              </td>
                              <td className="py-3">
                                <button
                                  onClick={() => {
                                    setStudentFileTarget(s.id);
                                    setAssignSearch("");
                                  }}
                                  className="body-font text-[11px] font-semibold text-zinc-500 border border-zinc-200 rounded-lg px-2 py-1 hover:bg-zinc-50 transition-colors"
                                >
                                  {s.assignedFile ? "Change" : "Assign"}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </SketchCard>

                  {studentFileTarget && (
                    <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="body-font text-xs font-semibold text-zinc-700">
                            Pick a file for{" "}
                            <span className="text-[#1A1020]">
                              {
                                classRoster.find(
                                  (s) => s.id === studentFileTarget,
                                )?.name
                              }
                            </span>
                          </p>
                          <p className="body-font text-[10px] text-zinc-400 mt-0.5">
                            Showing unmatched files only
                          </p>
                        </div>
                        <button
                          onClick={() => setStudentFileTarget(null)}
                          className="text-zinc-400 hover:text-zinc-600"
                        >
                          <X size={14} />
                        </button>
                      </div>
                      <div className="space-y-1 max-h-48 overflow-y-auto">
                        {unmatchedFiles.length === 0 ? (
                          <p className="body-font text-xs text-zinc-400 italic text-center py-4">
                            No unmatched files available
                          </p>
                        ) : (
                          unmatchedFiles.map((f) => (
                            <button
                              key={f.id}
                              onClick={() => {
                                setManualAssignments((p) => ({
                                  ...p,
                                  [studentFileTarget]: f.id,
                                }));
                                setStudentFileTarget(null);
                              }}
                              className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-zinc-50 transition-colors"
                            >
                              <FileText
                                size={13}
                                className="text-zinc-400 shrink-0"
                              />
                              <div>
                                <p className="body-font text-xs font-semibold text-zinc-700">
                                  {f.fileName}
                                </p>
                                <p className="body-font text-[10px] text-zinc-400">
                                  {f.size}
                                </p>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </SketchCard>
                  )}

                  {unmatchedFiles.length > 0 && !studentFileTarget && (
                    <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                      <p className="atlas-font text-sm font-black text-[#1A1020] mb-1">
                        Unrecognised Files
                      </p>
                      <p className="body-font text-xs text-zinc-400 mb-3">
                        These files have no valid student ID — assign them
                        manually.
                      </p>
                      <div className="space-y-2">
                        {unmatchedFiles.map((f) => {
                          const parsed =
                            f.fileName.match(/^(st-[a-z0-9-]+)_/)?.[1] ?? null;
                          return (
                            <div
                              key={f.id}
                              className="flex items-center gap-3 rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2.5"
                            >
                              <FileText
                                size={13}
                                className="text-zinc-400 shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="body-font text-xs font-semibold text-zinc-700 truncate">
                                  {f.fileName}
                                </p>
                                <p className="body-font text-[10px] text-zinc-400">
                                  {parsed
                                    ? `ID "${parsed}" not in roster`
                                    : "No student ID found"}
                                </p>
                              </div>
                              <button
                                onClick={() => {
                                  setFileStudentTarget(f.id);
                                  setAssignSearch("");
                                }}
                                className="body-font text-[11px] font-semibold text-zinc-500 border border-zinc-200 rounded-lg px-2.5 py-1.5 hover:bg-zinc-50 transition-colors shrink-0"
                              >
                                Assign to student
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </SketchCard>
                  )}

                  {fileStudentTarget && (
                    <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                      <div className="flex items-center justify-between mb-3">
                        <p className="body-font text-xs font-semibold text-zinc-700">
                          Assign{" "}
                          <span className="text-[#1A1020]">
                            {
                              files.find((f) => f.id === fileStudentTarget)
                                ?.fileName
                            }
                          </span>{" "}
                          to a student
                        </p>
                        <button
                          onClick={() => setFileStudentTarget(null)}
                          className="text-zinc-400 hover:text-zinc-600"
                        >
                          <X size={14} />
                        </button>
                      </div>
                      <div className="relative mb-3">
                        <Search
                          size={12}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                        />
                        <input
                          autoFocus
                          value={assignSearch}
                          onChange={(e) => setAssignSearch(e.target.value)}
                          placeholder="Search student…"
                          className="w-full rounded-xl border border-zinc-200 pl-8 pr-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300 focus:border-zinc-400"
                        />
                      </div>
                      <div className="space-y-1 max-h-48 overflow-y-auto">
                        {studentsWithoutFiles
                          .filter(
                            (s) =>
                              assignSearch === "" ||
                              s.name
                                .toLowerCase()
                                .includes(assignSearch.toLowerCase()),
                          )
                          .map((s) => (
                            <button
                              key={s.id}
                              onClick={() => {
                                setManualAssignments((p) => ({
                                  ...p,
                                  [s.id]: fileStudentTarget,
                                }));
                                setFileStudentTarget(null);
                              }}
                              className="w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-zinc-50 transition-colors"
                            >
                              <div className="w-7 h-7 rounded-full bg-zinc-100 flex items-center justify-center shrink-0">
                                <User size={12} className="text-zinc-500" />
                              </div>
                              <div>
                                <p className="body-font text-xs font-semibold text-[#1A1020]">
                                  {s.name}
                                </p>
                                <code className="body-font text-[10px] font-mono text-zinc-400">
                                  {s.id}
                                </code>
                              </div>
                            </button>
                          ))}
                      </div>
                    </SketchCard>
                  )}

                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => setStep("upload")}
                      className="inline-flex items-center gap-1.5 body-font text-sm text-zinc-400 hover:text-zinc-700 transition-colors"
                    >
                      <ArrowLeft size={14} /> Back
                    </button>
                    <button
                      onClick={() => setStep("review")}
                      disabled={missingCount > 0}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-xl px-5 py-2.5 body-font text-sm font-semibold transition-colors",
                        missingCount > 0
                          ? "bg-zinc-100 text-zinc-400 cursor-not-allowed"
                          : "bg-[#427AB5] text-white hover:bg-sky-600",
                      )}
                    >
                      {missingCount > 0
                        ? `${missingCount} student${missingCount > 1 ? "s" : ""} missing a file`
                        : "Continue to Review"}
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              );
            })()}

          {/* ── Step 3: Review ──────────────────────────────────────────────── */}
          {step === "review" && (
            <div className="space-y-4">
              <div className="flex gap-4 h-[78vh] min-h-[560px]">
                <SketchCard className="bg-white border border-zinc-200/70 rounded-lg w-72 shrink-0 flex flex-col overflow-hidden p-0">
                  <div className="px-4 py-3 border-b border-zinc-100 shrink-0">
                    <p className="atlas-font text-sm font-black text-[#1A1020]">
                      Files
                    </p>
                    <p className="body-font text-[11px] text-zinc-400 mt-0.5">
                      {files.filter((f) => f.reviewed).length}/{files.length}{" "}
                      reviewed
                    </p>
                  </div>
                  <div className="flex-1 overflow-y-auto py-2">
                    {files.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => {
                          setPreviewFile(f);
                          markReviewed(f.id);
                        }}
                        className={cn(
                          "w-full text-left px-4 py-3 flex items-start gap-2.5 transition-colors",
                          previewFile?.id === f.id
                            ? "bg-zinc-50"
                            : "hover:bg-zinc-50",
                        )}
                      >
                        <div
                          className={cn(
                            "w-1.5 h-1.5 rounded-full mt-1.5 shrink-0",
                            f.reviewed ? "bg-emerald-500" : "bg-zinc-200",
                          )}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="body-font text-xs font-semibold text-zinc-700 truncate">
                            {f.suggestedStudent?.name ?? "Unassigned"}
                          </p>
                          <p className="body-font text-[10px] text-zinc-400 truncate">
                            {f.fileName}
                          </p>
                        </div>
                        {f.flagged && (
                          <AlertCircle
                            size={12}
                            className="text-amber-500 shrink-0 mt-0.5"
                          />
                        )}
                      </button>
                    ))}
                  </div>
                </SketchCard>

                <SketchCard className="bg-white border border-zinc-200/70 rounded-lg flex-1 flex flex-col overflow-hidden p-0">
                  {previewFile ? (
                    <>
                      <div className="px-5 py-3 border-b border-zinc-100 flex items-center justify-between shrink-0">
                        <div>
                          <p className="body-font text-sm font-semibold text-[#1A1020]">
                            {previewFile.suggestedStudent?.name ?? "Unassigned"}
                          </p>
                          <p className="body-font text-[10px] text-zinc-400">
                            {previewFile.fileName}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => toggleFlagged(previewFile.id)}
                            className={cn(
                              "body-font text-[11px] font-semibold rounded-lg border px-2.5 py-1.5 transition-colors",
                              previewFile.flagged
                                ? "border-amber-200 bg-amber-50 text-amber-700"
                                : "border-zinc-200 text-zinc-500 hover:bg-zinc-50",
                            )}
                          >
                            {previewFile.flagged ? "Flagged" : "Flag"}
                          </button>
                          <button
                            onClick={() => {
                              markReviewed(previewFile.id);
                              const idx = files.findIndex(
                                (f) => f.id === previewFile.id,
                              );
                              if (idx < files.length - 1)
                                setPreviewFile(files[idx + 1]);
                            }}
                            className="body-font text-[11px] font-semibold text-emerald-700 border border-emerald-200 bg-emerald-50 rounded-lg px-2.5 py-1.5 hover:bg-emerald-100 transition-colors"
                          >
                            Approve & Next
                          </button>
                        </div>
                      </div>
                      <div className="flex-1 overflow-hidden bg-zinc-100 flex flex-col">
                        {previewFile.fileUrl ? (
                          <iframe
                            src={previewFile.fileUrl}
                            title={previewFile.fileName}
                            className="flex-1 w-full border-0"
                          />
                        ) : (
                          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                            <AlertCircle size={24} className="text-zinc-300 mb-3" />
                            <p className="body-font text-sm font-semibold text-zinc-500">
                              Preview unavailable
                            </p>
                            <p className="body-font text-xs text-zinc-400 mt-1">
                              This upload could not be matched to a student.
                            </p>
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                      <Eye size={24} className="text-zinc-300 mb-3" />
                      <p className="body-font text-sm font-semibold text-zinc-500">
                        Select a file to preview
                      </p>
                      <p className="body-font text-xs text-zinc-400 mt-1">
                        Click any file on the left
                      </p>
                    </div>
                  )}
                </SketchCard>
              </div>

              <div className="flex items-center justify-between">
                <button
                  onClick={() => setStep("index")}
                  className="inline-flex items-center gap-1.5 body-font text-sm text-zinc-400 hover:text-zinc-700 transition-colors"
                >
                  <ArrowLeft size={14} /> Back
                </button>
                <button
                  onClick={() => setStep("publish")}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1A1020] text-white px-5 py-2.5 body-font text-sm font-semibold hover:bg-zinc-800 transition-colors"
                >
                  Continue to Publish <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* ── Step 4: Publish ─────────────────────────────────────────────── */}
          {step === "publish" && (
            <div className="space-y-4">
              <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
                <p className="atlas-font text-base font-black text-[#1A1020] mb-1">
                  Ready to Publish
                </p>
                <p className="body-font text-xs text-zinc-500 mb-5">
                  Report cards will be available to parents via the portal.
                  Notifications will be sent automatically.
                </p>

                <div className="grid grid-cols-3 gap-3 mb-5">
                  <SketchCard className="rounded-xl bg-emerald-50 border border-emerald-100 p-4">
                    <p className="body-font text-xs text-emerald-600">
                      Ready to send
                    </p>
                    <p className="atlas-font mt-1 text-2xl font-black text-emerald-700">
                      {confirmed.length}
                    </p>
                  </SketchCard>
                  <SketchCard className="rounded-xl bg-amber-50 border border-amber-100 p-4">
                    <p className="body-font text-xs text-amber-600">Flagged</p>
                    <p className="atlas-font mt-1 text-2xl font-black text-amber-700">
                      {files.filter((f) => f.flagged).length}
                    </p>
                  </SketchCard>
                  <SketchCard className="rounded-xl bg-zinc-50 border border-zinc-100 p-4">
                    <p className="body-font text-xs text-zinc-500">
                      Class · Term
                    </p>
                    <p className="body-font mt-1 text-sm font-bold text-[#1A1020]">
                      {selectedClassroomObj?.name}
                    </p>
                    <p className="body-font text-xs text-zinc-400">
                      {termLabel}
                    </p>
                  </SketchCard>
                </div>

                <div className="rounded-xl border border-zinc-200 overflow-hidden mb-5">
                  <div className="px-4 py-2.5 bg-zinc-50 border-b border-zinc-200">
                    <p className="body-font text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      Recipients preview
                    </p>
                  </div>
                  <div className="divide-y divide-zinc-100">
                    {files
                      .filter((f) => !f.flagged && f.suggestedStudent)
                      .slice(0, 5)
                      .map((f) => (
                        <div
                          key={f.id}
                          className="flex items-center justify-between px-4 py-2.5"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-full bg-zinc-100 flex items-center justify-center">
                              <User size={11} className="text-zinc-500" />
                            </div>
                            <p className="body-font text-xs font-semibold text-zinc-700">
                              {f.suggestedStudent!.name}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 body-font text-[10px] font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700 rounded-full px-2 py-0.5">
                            <CheckCircle2 size={9} /> Ready
                          </span>
                        </div>
                      ))}
                  </div>
                </div>

                {files.filter((f) => f.flagged).length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 mb-5 flex items-start gap-2.5">
                    <AlertCircle
                      size={14}
                      className="text-amber-600 mt-0.5 shrink-0"
                    />
                    <div>
                      <p className="body-font text-xs font-semibold text-amber-800">
                        {files.filter((f) => f.flagged).length} flagged file
                        {files.filter((f) => f.flagged).length > 1
                          ? "s"
                          : ""}{" "}
                        excluded
                      </p>
                      <p className="body-font text-[11px] text-amber-700 mt-0.5">
                        Return to Review to resolve flagged report cards.
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setStep("review")}
                    className="inline-flex items-center gap-1.5 body-font text-sm text-zinc-400 hover:text-zinc-700 transition-colors"
                  >
                    <ArrowLeft size={14} /> Back to Review
                  </button>
                  <button
                    onClick={() => void handlePublish()}
                    disabled={isPublishing}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 text-white px-6 py-2.5 body-font text-sm font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-60"
                  >
                    <Send size={14} />{" "}
                    {isPublishing
                      ? "Publishing…"
                      : `Publish ${confirmed.length} Report Cards`}
                  </button>
                </div>
              </SketchCard>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
