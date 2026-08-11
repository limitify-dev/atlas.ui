"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  Search,
  Upload,
  Users,
  X,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import GradeLevelPills from "@/components/admin/academics/shared/GradeLevelPills";
import SketchCard from "@/components/admin/common/SketchCard";
import { cn } from "@/lib/utils";
import { useAllInvoices, usePendingSubmissions, useBulkReviewSubmissions } from "@/hooks/useFinance";
import { getGrades, getSections } from "@/lib/classrooms";
import type { Grade, Section } from "@/lib/classrooms";
import { api } from "@/lib/api";
import type { Invoice } from "@/lib/finance";

const STUDENTS_PER_PAGE = 15;

type PaymentStatus = "Paid" | "Pending" | "Overdue" | "Promise" | "Partial" | "Submitted";

type InvoiceRow = {
  id: string;
  feeItemName: string;
  amountDue: number;
  amountPaid: number;
  dueDate: string;
  status: PaymentStatus;
  currency: string;
  parentNote?: string;
  submissionId?: string;
};

type StudentGroup = {
  studentId: string;
  studentName: string;
  classroomName: string;
  invoices: InvoiceRow[];
  totalDue: number;
  totalPaid: number;
  outstanding: number;
  statusCounts: Partial<Record<PaymentStatus, number>>;
};

type ImportErrorRow = {
  row: number;
  field: string;
  message: string;
};

type PaymentPreviewRow = {
  row: number;
  invoiceId: string;
  studentId: string;
  studentName: string;
  title: string;
  currency: string;
  amountDue: number;
  amountPaid: number;
  balanceBefore: number;
  paymentAmount: number;
  balanceAfter: number;
  paymentDate: string;
  paymentMethod?: string;
  reference?: string;
  resultingStatus: "PAID" | "PARTIALLY_PAID";
};

type ImportPreviewState = {
  valid: number;
  errors: number;
  errorRows?: ImportErrorRow[];
  rows?: PaymentPreviewRow[];
  skipped?: number;
  totalPaymentAmount?: number;
  totalBalanceBefore?: number;
  totalBalanceAfter?: number;
};

type PaymentImportResult = {
  confirmed: number;
  fullyPaid: number;
  partiallyPaid: number;
  paymentTotal: number;
  remainingBalance: number;
};

const STATUS_CFG: Record<PaymentStatus, { label: string; cls: string }> = {
  Paid: { label: "Paid", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  Submitted: { label: "Awaiting Approval", cls: "border-violet-200 bg-violet-50 text-violet-700" },
  Pending: { label: "Pending", cls: "border-amber-200 bg-amber-50 text-amber-700" },
  Overdue: { label: "Overdue", cls: "border-rose-200 bg-rose-50 text-rose-700" },
  Promise: { label: "Promise to Pay", cls: "border-blue-200 bg-blue-50 text-blue-700" },
  Partial: { label: "Partial", cls: "border-orange-200 bg-orange-50 text-orange-700" },
};

const STATUS_FILTERS = ["All", "Submitted", "Pending", "Overdue", "Partial", "Promise", "Paid"] as const;

// Server-side status filter per chip, so the class/student view reflects the
// whole database rather than one page of invoices.
const API_STATUS: Partial<Record<(typeof STATUS_FILTERS)[number], string>> = {
  Submitted: "PENDING_VERIFICATION",
  Pending: "UNPAID",
  Overdue: "OVERDUE",
  Partial: "PARTIALLY_PAID",
  Paid: "PAID",
};

function mapApiStatus(status: Invoice["status"]): PaymentStatus {
  switch (status) {
    case "PAID": return "Paid";
    case "OVERDUE": return "Overdue";
    case "PARTIALLY_PAID": return "Partial";
    case "CANCELLED": return "Paid";
    case "PENDING_VERIFICATION": return "Submitted";
    default: return "Pending";
  }
}

function fmtAmt(n: number | undefined, cur = "RWF") {
  return `${(n ?? 0).toLocaleString()} ${cur}`;
}
function fmtDate(d: string | Date | undefined) {
  if (!d) return '—';
  try {
    if (d instanceof Date) {
      return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    }
    const dateStr = typeof d === 'string' && d.includes('T') ? d.split('T')[0] : d;
    return new Date(`${String(dateStr)}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return '—';
  }
}

function StatusBadge({ s, count }: { s: PaymentStatus; count?: number }) {
  const c = STATUS_CFG[s];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 body-font text-[11px] font-semibold", c.cls)}>
      {count !== undefined && count > 1 ? `${count} ${c.label}` : c.label}
    </span>
  );
}

function toInvoiceRow(inv: Invoice): InvoiceRow {
  return {
    id: inv.id,
    feeItemName: inv.feeDescription || inv.title || inv.description || 'Fee',
    amountDue: Number(inv.amount) || 0,
    amountPaid: Number(inv.amountPaid) || 0,
    dueDate: inv.dueDate || inv.issueDate || '',
    status: mapApiStatus(inv.status),
    currency: inv.currency || "RWF",
    parentNote: inv.submissions?.[0]?.note,
    submissionId: inv.submissions?.[0]?.id,
  };
}

function groupByStudent(invoices: Invoice[]): StudentGroup[] {
  const groups = new Map<string, StudentGroup>();

  for (const inv of invoices) {
    if (inv.status === "CANCELLED") continue;
    const sid = inv.student?.id || inv.studentId || "unknown";
    let group = groups.get(sid);
    if (!group) {
      const gradeCode = inv.student?.grade?.code || '';
      const sectionName = inv.student?.section?.name || '';
      group = {
        studentId: sid,
        studentName:
          inv.studentName ||
          (inv.student ? `${inv.student.firstName} ${inv.student.lastName}` : 'Student'),
        classroomName: gradeCode || sectionName ? `${gradeCode} ${sectionName}`.trim() : '—',
        invoices: [],
        totalDue: 0,
        totalPaid: 0,
        outstanding: 0,
        statusCounts: {},
      };
      groups.set(sid, group);
    }

    const row = toInvoiceRow(inv);
    group.invoices.push(row);
    group.totalDue += row.amountDue;
    group.totalPaid += row.amountPaid;
    if (row.status !== "Paid") {
      group.outstanding += Math.max(0, row.amountDue - row.amountPaid);
    }
    group.statusCounts[row.status] = (group.statusCounts[row.status] ?? 0) + 1;
  }

  const list = [...groups.values()];
  // Students owing the most first; fully-paid students sink to the bottom.
  list.sort((a, b) => b.outstanding - a.outstanding || a.studentName.localeCompare(b.studentName));
  for (const g of list) {
    g.invoices.sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
  }
  return list;
}

export default function FinanceOutstandingPage() {
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>("All");
  const [search, setSearch] = useState("");
  const [reminderSentIds, setReminderSentIds] = useState<Set<string>>(new Set());
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [importMode, setImportMode] = useState<'invoice' | 'paymentConfirmation'>('paymentConfirmation');
  const [importPreview, setImportPreview] = useState<ImportPreviewState | null>(null);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [isUploadingImport, setIsUploadingImport] = useState(false);
  const [isCommittingImport, setIsCommittingImport] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<PaymentImportResult | null>(null);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [selectedGradeId, setSelectedGradeId] = useState<string>("");
  const [selectedSectionId, setSelectedSectionId] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const pendingSubmissionsQuery = usePendingSubmissions();
  const pendingSubmissions = pendingSubmissionsQuery.data ?? [];
  const isLoadingPending = pendingSubmissionsQuery.isLoading;
  const [selectedSubmissionIds, setSelectedSubmissionIds] = useState<Set<string>>(new Set());
  const [isBulkReviewing, setIsBulkReviewing] = useState(false);
  const [bulkReviewError, setBulkReviewError] = useState<string | null>(null);
  const bulkReviewMutation = useBulkReviewSubmissions();

  const toggleSubmissionSelected = (id: string) => {
    setSelectedSubmissionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllSubmissions = () => {
    setSelectedSubmissionIds((prev) =>
      prev.size === pendingSubmissions.length
        ? new Set()
        : new Set(pendingSubmissions.map((s) => s.id)),
    );
  };

  async function bulkReview(approved: boolean) {
    if (selectedSubmissionIds.size === 0) return;
    setIsBulkReviewing(true);
    setBulkReviewError(null);
    try {
      const result = await bulkReviewMutation.mutateAsync({
        submissionIds: Array.from(selectedSubmissionIds),
        approved,
        reviewNote: approved ? undefined : "Declined via bulk review",
      });
      if (result.failed.length > 0) {
        setBulkReviewError(
          `${result.succeeded} of ${result.requested} processed. ${result.failed.length} failed — they may have already been reviewed.`,
        );
      }
      setSelectedSubmissionIds(new Set());
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to review submissions";
      setBulkReviewError(msg);
    } finally {
      setIsBulkReviewing(false);
    }
  }

  const sectionId = selectedSectionId || undefined;
  const gradeId = !selectedSectionId && selectedGradeId ? selectedGradeId : undefined;
  const invoicesQuery = useAllInvoices({ status: API_STATUS[statusFilter], sectionId, gradeId });
  const students = useMemo(
    () => groupByStudent(invoicesQuery.data ?? []),
    [invoicesQuery.data],
  );
  const isLoading = invoicesQuery.isLoading;
  const loadError = invoicesQuery.error instanceof Error ? invoicesQuery.error.message : null;
  const isRefreshing = invoicesQuery.isFetching || pendingSubmissionsQuery.isFetching;
  const refresh = () => {
    invoicesQuery.refetch();
    pendingSubmissionsQuery.refetch();
  };

  // Load grades on mount
  useEffect(() => {
    getGrades()
      .then((res) => setGrades(res.items ?? res.data ?? []))
      .catch(() => setGrades([]));
  }, []);

  // Load sections when grade changes
  useEffect(() => {
    if (!selectedGradeId) {
      setSections([]);
      setSelectedSectionId("");
      return;
    }
    getSections(selectedGradeId)
      .then((res) => setSections(res.items ?? res.data ?? []))
      .catch(() => setSections([]));
    setSelectedSectionId("");
  }, [selectedGradeId]);

  const filtered = useMemo(() => {
    let list = students;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((s) => s.studentName.toLowerCase().includes(q));
    }
    return list;
  }, [students, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / STUDENTS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStudents = filtered.slice(
    (safePage - 1) * STUDENTS_PER_PAGE,
    safePage * STUDENTS_PER_PAGE,
  );

  const submittedCount = students.reduce(
    (sum, s) => sum + (s.statusCounts.Submitted ?? 0),
    0,
  );
  const totalOutstanding = students.reduce((sum, s) => sum + s.outstanding, 0);
  const studentsWithBalance = students.filter((s) => s.outstanding > 0).length;

  async function approvePayment(submissionId?: string) {
    if (!submissionId) return;
    try {
      await api.post(`/finance/submissions/${submissionId}/review`, { approved: true });
      refresh();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to approve payment';
      alert(`Error: ${msg}`);
    }
  }

  async function declinePayment(submissionId?: string) {
    if (!submissionId) return;
    try {
      await api.post(`/finance/submissions/${submissionId}/review`, { approved: false });
      refresh();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to decline payment';
      alert(`Error: ${msg}`);
    }
  }

  async function sendReminder(invoiceId: string) {
    try {
      await api.post(`/finance/invoices/reminders/send`, { invoiceId });
      setReminderSentIds((prev) => new Set([...prev, invoiceId]));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to send reminder';
      alert(`Error: ${msg}`);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setImportFileName(file.name);
      setImportPreview(null);
      setImportError(null);
    }
  }

  function changeImportMode(
    mode: "invoice" | "paymentConfirmation",
  ) {
    setImportMode(mode);
    setImportPreview(null);
    setImportError(null);
    setImportFileName(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleDownloadTemplate() {
    setIsDownloadingTemplate(true);
    setImportError(null);
    try {
      const endpoint =
        importMode === "paymentConfirmation"
          ? "/api/atlas/finance/import/payments/template"
          : "/api/atlas/finance/import/template";
      const response = await fetch(endpoint, { credentials: "include" });
      if (!response.ok) throw new Error("Failed to download template");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        importMode === "paymentConfirmation"
          ? "payment_reconciliation.xlsx"
          : "invoice_import_template.xlsx";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch {
      setImportError("Failed to download template. Please try again.");
    } finally {
      setIsDownloadingTemplate(false);
    }
  }

  async function handleImportPreview() {
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setImportError("Please select a file first.");
      return;
    }

    setIsUploadingImport(true);
    setImportError(null);
    setImportPreview(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const previewEndpoint =
        importMode === "paymentConfirmation"
          ? "/api/atlas/finance/import/payments/preview"
          : "/api/atlas/finance/import/preview";
      const response = await fetch(previewEndpoint, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.message || "Failed to preview import");
      }

      const data = await response.json();
      const preview = data.data ?? data;

      if (importMode === "paymentConfirmation") {
        setImportPreview({
          valid: preview.valid?.length ?? 0,
          errors: preview.errors?.length ?? 0,
          errorRows: preview.errors ?? [],
          rows: preview.valid ?? [],
          skipped: preview.skipped ?? 0,
          totalPaymentAmount: preview.totalPaymentAmount ?? 0,
          totalBalanceBefore: preview.totalBalanceBefore ?? 0,
          totalBalanceAfter: preview.totalBalanceAfter ?? 0,
        });
      } else {
        setImportPreview({
          valid: preview.valid?.length ?? preview.totalCount ?? 0,
          errors: preview.errors?.length ?? 0,
          errorRows: preview.errors ?? [],
        });
      }
    } catch (e) {
      setImportError(e instanceof Error ? e.message : "Failed to preview import");
    } finally {
      setIsUploadingImport(false);
    }
  }

  async function handleImportCommit() {
    const file = fileInputRef.current?.files?.[0];
    if (!file || importPreview?.errors !== 0) return;

    setIsCommittingImport(true);
    try {
      let commitResponse: Response;
      if (importMode === "paymentConfirmation") {
        const commitFormData = new FormData();
        commitFormData.append("file", file);
        commitResponse = await fetch(
          "/api/atlas/finance/import/payments/commit-file",
          {
            method: "POST",
            body: commitFormData,
            credentials: "include",
          },
        );
      } else {
        const previewFormData = new FormData();
        previewFormData.append("file", file);
        const previewResponse = await fetch(
          "/api/atlas/finance/import/preview",
          {
            method: "POST",
            body: previewFormData,
            credentials: "include",
          },
        );
        if (!previewResponse.ok) {
          const err = await previewResponse.json().catch(() => ({}));
          throw new Error(err.message || "Failed to process import");
        }
        const previewData = await previewResponse.json();
        const preview = previewData.data ?? previewData;
        commitResponse = await fetch("/api/atlas/finance/import/commit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            valid: preview.valid,
            errors: preview.errors,
          }),
          credentials: "include",
        });
      }

      if (!commitResponse.ok) {
        const err = await commitResponse.json().catch(() => ({}));
        throw new Error(err.message || "Failed to commit import");
      }

      const commitData = await commitResponse.json();
      const result = commitData.data ?? commitData;
      if (importMode === "paymentConfirmation") {
        setImportSuccess(result as PaymentImportResult);
      }
      refresh();
      setShowImport(false);
      setImportPreview(null);
      setImportFileName(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (e) {
      setImportError(e instanceof Error ? e.message : "Failed to commit import");
    } finally {
      setIsCommittingImport(false);
    }
  }

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Payments"
        subtitle="Fee balances grouped by student. Filter by class, expand a student to see their invoices, review submissions, and send reminders."
        breadcrumbs={["Finance", "Payments"]}
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={refresh}
              disabled={isRefreshing}
              title="Refresh"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw size={13} className={cn(isRefreshing && "animate-spin")} />
              Refresh
            </button>
            <button
              onClick={() => setShowImport((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
            >
              <FileSpreadsheet size={13} /> Import Excel
            </button>
          </div>
        }
      />

      {loadError && (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
          <X size={14} className="text-rose-600 shrink-0" />
          <p className="body-font text-xs font-semibold text-rose-800">{loadError}</p>
          <button onClick={refresh} className="ml-auto body-font text-[11px] font-semibold text-rose-700 hover:underline">
            Retry
          </button>
        </div>
      )}

      {importSuccess && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
          <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
          <div>
            <p className="body-font text-xs font-semibold text-emerald-800">
              {importSuccess.confirmed} payment
              {importSuccess.confirmed !== 1 ? "s" : ""} confirmed ·{" "}
              {fmtAmt(importSuccess.paymentTotal)}
            </p>
            <p className="body-font mt-0.5 text-[11px] text-emerald-700">
              {importSuccess.fullyPaid} invoice
              {importSuccess.fullyPaid !== 1 ? "s" : ""} fully paid ·{" "}
              {importSuccess.partiallyPaid} partial ·{" "}
              {fmtAmt(importSuccess.remainingBalance)} remaining on imported
              invoices
            </p>
          </div>
          <button
            type="button"
            onClick={() => setImportSuccess(null)}
            aria-label="Dismiss payment import result"
            className="ml-auto text-emerald-600 hover:text-emerald-800"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {submittedCount > 0 && (
        <div className="flex items-center gap-2.5 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3">
          <CheckCircle2 size={14} className="text-violet-600 shrink-0" />
          <p className="body-font text-xs font-semibold text-violet-800">
            {submittedCount} payment{submittedCount !== 1 ? "s" : ""} submitted by parents — awaiting your approval
          </p>
          <button onClick={() => { setStatusFilter("Submitted"); setCurrentPage(1); }} className="ml-auto body-font text-[11px] font-semibold text-violet-700 hover:underline">
            Review now
          </button>
        </div>
      )}

      {showImport && (
        <SketchCard className="border border-zinc-200/70 bg-white">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="body-font text-sm font-semibold text-zinc-700">
                Excel import
              </p>
              <p className="body-font text-[11px] text-zinc-400 mt-0.5">
                {importMode === 'invoice'
                  ? 'Create new invoices using the supplied invoice template.'
                  : 'Reconcile payments against current database invoices and preview every balance change.'}
              </p>
            </div>
            <button
              onClick={handleDownloadTemplate}
              disabled={isDownloadingTemplate}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 body-font text-[11px] font-semibold text-[#315F91] transition-colors hover:bg-blue-100 disabled:opacity-50"
            >
              {isDownloadingTemplate ? <Loader2 size={11} className="animate-spin" /> : <Download size={11} />}
              {isDownloadingTemplate
                ? "Preparing…"
                : importMode === "paymentConfirmation"
                  ? "Download open invoices"
                  : "Download invoice template"}
            </button>
          </div>

          <div className="mb-4 grid grid-cols-2 rounded-xl bg-zinc-100 p-1">
            <button
              type="button"
              onClick={() => changeImportMode("invoice")}
              className={`rounded-lg px-3 py-2 body-font text-xs font-semibold transition-colors ${
                importMode === "invoice"
                  ? "bg-white text-[#1A1020] shadow-sm"
                  : "text-zinc-500 hover:text-zinc-700"
              }`}
            >
              Create invoices
            </button>
            <button
              type="button"
              onClick={() => changeImportMode("paymentConfirmation")}
              className={`rounded-lg px-3 py-2 body-font text-xs font-semibold transition-colors ${
                importMode === "paymentConfirmation"
                  ? "bg-white text-[#1A1020] shadow-sm"
                  : "text-zinc-500 hover:text-zinc-700"
              }`}
            >
              Confirm payments
            </button>
          </div>

          {importMode === "paymentConfirmation" && (
            <div className="mb-4 grid gap-2 rounded-xl border border-blue-100 bg-blue-50/60 p-3 sm:grid-cols-3">
              {[
                ["1", "Download current invoices"],
                ["2", "Fill paymentAmount"],
                ["3", "Preview and confirm"],
              ].map(([step, label]) => (
                <div key={step} className="flex items-center gap-2">
                  <span className="atlas-font flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#427AB5] text-[10px] font-black text-white">
                    {step}
                  </span>
                  <span className="body-font text-[11px] font-medium text-blue-900">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          )}
          <div
            className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-200 py-7 text-center cursor-pointer hover:border-zinc-300 hover:bg-zinc-50 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.csv"
              className="hidden"
              onChange={handleFileChange}
            />
            {importFileName ? (
              <>
                <FileSpreadsheet size={22} className="text-[#427AB5] mb-2" />
                <p className="body-font text-sm font-semibold text-zinc-600">{importFileName}</p>
                <p className="body-font text-xs text-zinc-400 mt-0.5">Click to change file</p>
              </>
            ) : (
              <>
                <Upload size={22} className="text-zinc-300 mb-2" />
                <p className="body-font text-sm font-semibold text-zinc-600">Drop your Excel file here</p>
                <p className="body-font text-xs text-zinc-400 mt-0.5">
                  or <span className="text-[#1A1020] font-semibold underline underline-offset-2">browse files</span>&nbsp;&middot; .xlsx &middot; .csv
                </p>
              </>
            )}
          </div>
          {importFileName && (
            <div className="mt-3 flex gap-2">
              <button
                onClick={handleImportPreview}
                disabled={isUploadingImport}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors disabled:opacity-50"
              >
                {isUploadingImport ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    Previewing...
                  </>
                ) : (
                  <>
                    <Upload size={13} />
                    Preview
                  </>
                )}
              </button>
              {importPreview && importPreview.errors === 0 && importPreview.valid > 0 && (
                <button
                  onClick={handleImportCommit}
                  disabled={isCommittingImport}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 body-font text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors disabled:opacity-50"
                >
                  {isCommittingImport ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      Committing...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={13} />
                      {importMode === 'paymentConfirmation' ? 'Confirm Payments' : 'Import Invoices'}
                    </>
                  )}
                </button>
              )}
            </div>
          )}
          {importError && (
            <div className="mt-3 rounded-lg bg-rose-50 border border-rose-100 p-3">
              <p className="body-font text-xs text-rose-600">{importError}</p>
            </div>
          )}
          {importPreview && (
            <div className="mt-3 space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="body-font text-xs font-semibold text-zinc-700">
                  {importMode === "paymentConfirmation"
                    ? "Payment reconciliation preview"
                    : "Invoice import preview"}
                </p>
                {importMode === "paymentConfirmation" &&
                  (importPreview.skipped ?? 0) > 0 && (
                    <span className="body-font text-[10px] text-zinc-400">
                      {importPreview.skipped} blank payment row
                      {importPreview.skipped !== 1 ? "s" : ""} ignored
                    </span>
                  )}
              </div>
              <div className="flex flex-wrap gap-4 text-xs">
                <span className="text-emerald-700">
                  &check; {importPreview.valid} valid row{importPreview.valid !== 1 ? "s" : ""}
                </span>
                {importPreview.errors > 0 && (
                  <span className="text-rose-600">
                    &cross; {importPreview.errors} error{importPreview.errors !== 1 ? "s" : ""}
                  </span>
                )}
              </div>
              {importMode === "paymentConfirmation" &&
                importPreview.rows &&
                importPreview.rows.length > 0 && (
                  <>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <div className="rounded-lg border border-zinc-200 bg-white p-3">
                        <p className="body-font text-[10px] uppercase tracking-wide text-zinc-400">
                          Balance before
                        </p>
                        <p className="atlas-font mt-1 text-lg font-black text-[#1A1020]">
                          {fmtAmt(importPreview.totalBalanceBefore)}
                        </p>
                      </div>
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                        <p className="body-font text-[10px] uppercase tracking-wide text-emerald-600">
                          Payments to apply
                        </p>
                        <p className="atlas-font mt-1 text-lg font-black text-emerald-700">
                          − {fmtAmt(importPreview.totalPaymentAmount)}
                        </p>
                      </div>
                      <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                        <p className="body-font text-[10px] uppercase tracking-wide text-blue-600">
                          Balance after
                        </p>
                        <p className="atlas-font mt-1 text-lg font-black text-[#315F91]">
                          {fmtAmt(importPreview.totalBalanceAfter)}
                        </p>
                      </div>
                    </div>

                    <div className="max-h-72 overflow-auto rounded-lg border border-zinc-200 bg-white">
                      <table className="w-full min-w-190 text-left body-font text-xs">
                        <thead className="sticky top-0 bg-zinc-50 text-[10px] uppercase tracking-wide text-zinc-400">
                          <tr>
                            <th className="px-3 py-2 font-medium">Student</th>
                            <th className="px-3 py-2 font-medium">Invoice</th>
                            <th className="px-3 py-2 text-right font-medium">Before</th>
                            <th className="px-3 py-2 text-right font-medium">Payment</th>
                            <th className="px-3 py-2 text-right font-medium">After</th>
                            <th className="px-3 py-2 font-medium">Result</th>
                          </tr>
                        </thead>
                        <tbody>
                          {importPreview.rows.map((row) => (
                            <tr key={row.invoiceId} className="border-t border-zinc-100 text-zinc-600">
                              <td className="px-3 py-2.5">
                                <p className="font-semibold text-[#1A1020]">{row.studentName}</p>
                                <p className="text-[10px] text-zinc-400">{row.studentId}</p>
                              </td>
                              <td className="max-w-56 px-3 py-2.5">
                                <p className="truncate font-medium" title={row.title}>{row.title}</p>
                                {row.reference ? (
                                  <p className="text-[10px] text-zinc-400">Ref: {row.reference}</p>
                                ) : null}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2.5 text-right">
                                {fmtAmt(row.balanceBefore, row.currency)}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold text-emerald-700">
                                − {fmtAmt(row.paymentAmount, row.currency)}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold text-[#315F91]">
                                {fmtAmt(row.balanceAfter, row.currency)}
                              </td>
                              <td className="px-3 py-2.5">
                                <span
                                  className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                    row.resultingStatus === "PAID"
                                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                      : "border-orange-200 bg-orange-50 text-orange-700"
                                  }`}
                                >
                                  {row.resultingStatus === "PAID" ? "Paid" : "Partial"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              {importPreview.errorRows && importPreview.errorRows.length > 0 && (
                <div className="max-h-32 space-y-1 overflow-y-auto rounded-lg border border-rose-100 bg-rose-50 p-2.5">
                  {importPreview.errorRows.slice(0, 10).map((err, i) => (
                    <p key={i} className="body-font text-[10px] text-rose-600">
                      Row {err.row}: {err.field} &mdash; {err.message}
                    </p>
                  ))}
                  {importPreview.errorRows.length > 10 && (
                    <p className="body-font text-[10px] text-zinc-400">...and {importPreview.errorRows.length - 10} more</p>
                  )}
                </div>
              )}
            </div>
          )}
        </SketchCard>
      )}

      {/* Class selector */}
      <SketchCard className="border border-zinc-200/70 bg-white space-y-3">
        <GradeLevelPills
          grades={grades}
          value={selectedGradeId}
          onChange={(id) => { setSelectedGradeId(id); setCurrentPage(1); setExpandedStudentId(null); }}
          allLabel="All Students"
        />
        {selectedGradeId && sections.length > 0 && (
          <div className="flex items-start gap-3">
            <span className="body-font text-[11px] font-semibold uppercase tracking-wide text-zinc-400 whitespace-nowrap pt-2.5 w-20 shrink-0 text-right">
              Section
            </span>
            <ChevronRight size={13} className="text-zinc-300 mt-2.5 shrink-0" />
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => { setSelectedSectionId(""); setCurrentPage(1); setExpandedStudentId(null); }}
                className={cn(
                  "inline-flex items-center rounded-xl border px-3.5 py-2 body-font text-sm font-semibold transition-colors focus:outline-none",
                  !selectedSectionId ? "border-[#427AB5] bg-[#427AB5] text-white" : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50",
                )}
              >
                All
              </button>
              {sections.map((sec) => (
                <button
                  key={sec.id}
                  onClick={() => { setSelectedSectionId(sec.id); setCurrentPage(1); setExpandedStudentId(null); }}
                  className={cn(
                    "inline-flex items-center rounded-xl border px-3.5 py-2 body-font text-sm font-semibold transition-colors focus:outline-none",
                    selectedSectionId === sec.id ? "border-[#427AB5] bg-[#427AB5] text-white" : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50",
                  )}
                >
                  {sec.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </SketchCard>

      {/* Summary strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-3">
          <p className="body-font text-xs text-zinc-500">Students</p>
          <p className="atlas-font mt-1 text-lg font-black text-[#1A1020]">
            {isLoading ? "—" : students.length}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-3">
          <p className="body-font text-xs text-zinc-500">With Balance</p>
          <p className="atlas-font mt-1 text-lg font-black text-amber-700">
            {isLoading ? "—" : studentsWithBalance}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-3">
          <p className="body-font text-xs text-zinc-500">Total Outstanding</p>
          <p className="atlas-font mt-1 text-lg font-black text-[#1A1020]">
            {isLoading ? "—" : fmtAmt(totalOutstanding)}
          </p>
        </div>
      </div>

      {/* Pending payment approvals — flattened across all students, with
          bulk select so reviewing many submissions is one request instead
          of expanding each student and approving one at a time. */}
      {(isLoadingPending || pendingSubmissions.length > 0) && (
        <SketchCard className="border border-violet-200/70 bg-violet-50/40 p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-violet-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={pendingSubmissions.length > 0 && selectedSubmissionIds.size === pendingSubmissions.length}
                onChange={toggleSelectAllSubmissions}
                disabled={pendingSubmissions.length === 0}
                className="h-3.5 w-3.5 rounded border-zinc-300"
              />
              <p className="body-font text-xs font-semibold text-violet-900">
                {isLoadingPending
                  ? "Loading pending approvals…"
                  : `${pendingSubmissions.length} payment submission${pendingSubmissions.length !== 1 ? "s" : ""} awaiting review`}
              </p>
            </div>
            {selectedSubmissionIds.size > 0 && (
              <div className="flex items-center gap-2 shrink-0">
                <span className="body-font text-[11px] text-violet-700">{selectedSubmissionIds.size} selected</span>
                <button
                  onClick={() => bulkReview(false)}
                  disabled={isBulkReviewing}
                  className="body-font text-xs font-semibold text-zinc-500 border border-zinc-200 bg-white rounded-lg px-3 py-1.5 hover:bg-zinc-50 transition-colors disabled:opacity-50"
                >
                  Decline Selected
                </button>
                <button
                  onClick={() => bulkReview(true)}
                  disabled={isBulkReviewing}
                  className="inline-flex items-center gap-1.5 body-font text-xs font-semibold text-white bg-emerald-600 rounded-lg px-3 py-1.5 hover:bg-emerald-700 transition-colors disabled:opacity-50"
                >
                  {isBulkReviewing && <Loader2 size={11} className="animate-spin" />}
                  Approve Selected
                </button>
              </div>
            )}
          </div>

          {bulkReviewError && (
            <div className="px-4 py-2 border-b border-violet-100 body-font text-xs text-amber-700 bg-amber-50">
              {bulkReviewError}
            </div>
          )}

          {pendingSubmissions.length > 0 && (
            <div className="divide-y divide-violet-100 max-h-80 overflow-y-auto">
              {pendingSubmissions.map((sub) => {
                const studentName = `${sub.invoice.student.firstName} ${sub.invoice.student.lastName}`;
                const classroom = [sub.invoice.student.grade?.code, sub.invoice.student.section?.name]
                  .filter(Boolean)
                  .join(" ");
                const amount = sub.amountClaimed ?? sub.invoice.amount;
                return (
                  <label
                    key={sub.id}
                    className="flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-violet-50 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedSubmissionIds.has(sub.id)}
                      onChange={() => toggleSubmissionSelected(sub.id)}
                      className="h-3.5 w-3.5 rounded border-zinc-300 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="body-font text-sm font-semibold text-[#1A1020] truncate">
                        {studentName} {classroom && <span className="text-zinc-400 font-normal">· {classroom}</span>}
                      </p>
                      <p className="body-font text-xs text-zinc-500 truncate">
                        {sub.invoice.title || "Fee"} — {sub.note || "No note provided"}
                      </p>
                    </div>
                    <p className="body-font text-sm font-bold text-[#1A1020] shrink-0">{fmtAmt(Number(amount))}</p>
                  </label>
                );
              })}
            </div>
          )}
        </SketchCard>
      )}

      {/* Search + status filter */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-48">
          <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
          <input
            value={search} onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
            placeholder="Search student…"
            className="w-full rounded-xl border border-zinc-200 bg-white pl-8 pr-8 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-400 focus:border-zinc-400"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"><X size={12} /></button>
          )}
        </div>
        <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden">
          {STATUS_FILTERS.map((s) => (
            <button key={s} onClick={() => { setStatusFilter(s); setCurrentPage(1); }}
              className={cn("px-3 py-2 body-font text-xs font-semibold transition-colors", statusFilter === s ? "bg-[#427AB5] text-white" : "bg-white text-zinc-500 hover:bg-zinc-50")}
            >{s}</button>
          ))}
        </div>
      </div>

      {/* Student list */}
      <SketchCard className="border border-zinc-200/70 bg-white p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between">
          <p className="body-font text-xs text-zinc-400">
            {isLoading
              ? "Loading..."
              : `${filtered.length} student${filtered.length !== 1 ? "s" : ""}${statusFilter !== "All" ? ` with ${statusFilter.toLowerCase()} invoices` : ""}`}
          </p>
          {statusFilter !== "All" && (
            <button onClick={() => { setStatusFilter("All"); setCurrentPage(1); }} className="body-font text-[11px] text-zinc-400 hover:text-zinc-600 flex items-center gap-1">
              <X size={10} /> Clear filter
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="px-4 py-10 text-center">
            <Loader2 size={18} className="mx-auto text-zinc-300 animate-spin mb-2" />
            <p className="body-font text-xs text-zinc-400">Loading student balances...</p>
          </div>
        ) : pageStudents.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <Users size={22} className="mx-auto text-zinc-300 mb-2" />
            <p className="body-font text-xs text-zinc-400">No students match your filters.</p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {pageStudents.map((s) => {
              const isExpanded = expandedStudentId === s.studentId;
              return (
                <div key={s.studentId}>
                  {/* Student row */}
                  <button
                    onClick={() => setExpandedStudentId(isExpanded ? null : s.studentId)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 text-left transition-colors",
                      isExpanded ? "bg-zinc-50" : "hover:bg-zinc-50",
                    )}
                  >
                    <ChevronDown
                      size={14}
                      className={cn("text-zinc-400 shrink-0 transition-transform", !isExpanded && "-rotate-90")}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="body-font text-sm font-semibold text-[#1A1020] truncate">{s.studentName}</p>
                      <p className="body-font text-xs text-zinc-400">
                        {s.classroomName} &middot; {s.invoices.length} invoice{s.invoices.length !== 1 ? "s" : ""}
                      </p>
                    </div>
                    <div className="hidden sm:flex flex-wrap gap-1 justify-end max-w-56">
                      {(Object.entries(s.statusCounts) as [PaymentStatus, number][])
                        .filter(([st]) => st !== "Paid")
                        .map(([st, count]) => (
                          <StatusBadge key={st} s={st} count={count} />
                        ))}
                      {s.outstanding === 0 && <StatusBadge s="Paid" />}
                    </div>
                    <div className="text-right shrink-0 w-32">
                      <p className={cn("body-font text-sm font-bold", s.outstanding > 0 ? "text-[#1A1020]" : "text-emerald-700")}>
                        {s.outstanding > 0 ? fmtAmt(s.outstanding) : "Settled"}
                      </p>
                      <p className="body-font text-[11px] text-zinc-400">
                        paid {fmtAmt(s.totalPaid)} / {fmtAmt(s.totalDue)}
                      </p>
                    </div>
                  </button>

                  {/* Expanded invoices */}
                  {isExpanded && (
                    <div className="border-t border-zinc-100 bg-zinc-50/50 px-4 py-3 sm:pl-11">
                      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
                        <table className="w-full min-w-150 text-left">
                          <thead>
                            <tr className="border-b border-zinc-100 text-[11px] uppercase tracking-wide text-zinc-400">
                              <th className="px-3 py-2">Fee Item</th>
                              <th className="px-3 py-2 text-right">Amount</th>
                              <th className="px-3 py-2 text-right">Paid</th>
                              <th className="px-3 py-2">Deadline</th>
                              <th className="px-3 py-2">Status</th>
                              <th className="px-3 py-2 w-28" />
                            </tr>
                          </thead>
                          <tbody>
                            {s.invoices.map((inv) => (
                              <React.Fragment key={inv.id}>
                                <tr className="border-b border-zinc-50 last:border-0 text-sm text-zinc-700">
                                  <td className="px-3 py-2.5 font-medium text-[#1A1020]">{inv.feeItemName}</td>
                                  <td className="px-3 py-2.5 text-right font-semibold">{fmtAmt(inv.amountDue, inv.currency)}</td>
                                  <td className="px-3 py-2.5 text-right text-zinc-500">{fmtAmt(inv.amountPaid, inv.currency)}</td>
                                  <td className="px-3 py-2.5 text-zinc-500">{fmtDate(inv.dueDate)}</td>
                                  <td className="px-3 py-2.5"><StatusBadge s={inv.status} /></td>
                                  <td className="px-3 py-2.5">
                                    {(inv.status === "Pending" || inv.status === "Overdue" || inv.status === "Partial" || inv.status === "Promise") && (
                                      <button
                                        onClick={() => sendReminder(inv.id)}
                                        disabled={reminderSentIds.has(inv.id)}
                                        className={cn(
                                          "inline-flex items-center gap-1 body-font text-[11px] font-semibold border rounded-lg px-2 py-1 transition-colors",
                                          reminderSentIds.has(inv.id)
                                            ? "border-zinc-200 bg-zinc-50 text-zinc-300 cursor-default"
                                            : "border-zinc-200 text-zinc-500 hover:bg-zinc-50",
                                        )}
                                      >
                                        <Bell size={10} />
                                        {reminderSentIds.has(inv.id) ? "Reminded" : "Remind"}
                                      </button>
                                    )}
                                  </td>
                                </tr>
                                {inv.status === "Submitted" && (
                                  <tr className="border-b border-violet-100 last:border-0 bg-violet-50/60">
                                    <td colSpan={6} className="px-4 py-3">
                                      <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div className="min-w-0">
                                          <p className="body-font text-[11px] font-semibold text-violet-900">Parent note</p>
                                          <p className="body-font text-xs text-zinc-700 mt-0.5">{inv.parentNote || "No note provided."}</p>
                                        </div>
                                        <div className="flex gap-2 shrink-0">
                                          <button onClick={() => declinePayment(inv.submissionId)} className="body-font text-xs font-semibold text-zinc-500 border border-zinc-200 bg-white rounded-lg px-3 py-1.5 hover:bg-zinc-50 transition-colors">Decline</button>
                                          <button onClick={() => approvePayment(inv.submissionId)} className="body-font text-xs font-semibold text-white bg-emerald-600 rounded-lg px-3 py-1.5 hover:bg-emerald-700 transition-colors">Approve Payment</button>
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </React.Fragment>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </SketchCard>

      {/* Pagination */}
      {filtered.length > STUDENTS_PER_PAGE && (
        <div className="flex justify-center items-center gap-2 mt-4">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={safePage === 1}
            className="px-3 py-1.5 body-font text-xs font-semibold border border-zinc-200 rounded-lg disabled:opacity-50"
          >
            Previous
          </button>
          <span className="body-font text-xs text-zinc-500">
            Page {safePage} of {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={safePage >= totalPages}
            className="px-3 py-1.5 body-font text-xs font-semibold border border-zinc-200 rounded-lg disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
