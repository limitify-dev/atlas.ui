"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, ChevronRight, Download, FileSpreadsheet, Loader2, Search, Upload, X } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import GradeLevelPills from "@/components/admin/academics/shared/GradeLevelPills";
import SketchCard from "@/components/admin/common/SketchCard";
import { cn } from "@/lib/utils";
import { getInvoices } from "@/lib/finance";
import { getGrades, getSections } from "@/lib/classrooms";
import type { Grade, Section } from "@/lib/classrooms";
import { api } from "@/lib/api";
import type { Invoice } from "@/lib/finance";

const PAGE_SIZE = 20;

type PaymentStatus = "Paid" | "Pending" | "Overdue" | "Promise" | "Partial" | "Submitted";

type Balance = {
  id: string;
  studentName: string;
  parentName: string;
  parentPhone: string;
  classroomName: string;
  feeItemName: string;
  amountDue: number;
  amountPaid: number;
  dueDate: string;
  status: PaymentStatus;
  currency: string;
  parentNote?: string;
  promiseDate?: string;
  student?: {
    id: string;
    grade?: { code: string; name: string };
    section?: { name: string };
  };
  submissionId?: string; // For tracking payment submissions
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

// Server-side status filter per chip. Filtering must happen in the API query:
// invoices are paginated ordered by dueDate, so a grace-period extension can
// push a submitted invoice to the last page where client-side filtering
// would never surface it.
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
    // Handle Date objects (from Prisma serialization)
    if (d instanceof Date) {
      return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    }
    // Handle ISO date strings (e.g., 2025-06-27T00:00:00.000Z)
    const dateStr = typeof d === 'string' && d.includes('T') ? d.split('T')[0] : d;
    return new Date(`${String(dateStr)}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return '—';
  }
}

function StatusBadge({ s }: { s: PaymentStatus }) {
  const c = STATUS_CFG[s];
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 body-font text-[11px] font-semibold", c.cls)}>
      {c.label}
    </span>
  );
}

function invoiceToBalance(inv: Invoice): Balance {
  const gradeCode = inv.student?.grade?.code || '';
  const sectionName = inv.student?.section?.name || inv.student?.grade?.name || '';
  const classroomName = gradeCode && sectionName ? `${gradeCode}${sectionName}` : (sectionName || '—');
  const submissionNote = inv.submissions?.[0]?.note;
  
  return {
    id: inv.id,
    studentName: inv.studentName || (inv.student ? `${inv.student.firstName} ${inv.student.lastName}` : 'Student'),
    parentName: "—",
    parentPhone: "—",
    classroomName,
    feeItemName: inv.feeDescription || inv.description || 'Fee',
    amountDue: inv.amount ?? 0,
    amountPaid: inv.amountPaid ?? 0,
    dueDate: inv.dueDate || inv.issueDate || '',
    status: mapApiStatus(inv.status),
    currency: "RWF",
    student: inv.student,
    submissionId: inv.submissions?.[0]?.id,
    parentNote: submissionNote,
  };
}

export default function FinanceOutstandingPage() {
  const [balances, setBalances] = useState<Balance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>("All");
  const [search, setSearch] = useState("");
  const [reminderSentIds, setReminderSentIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [importMode, setImportMode] = useState<'invoice' | 'paymentConfirmation'>('invoice');
  const [importPreview, setImportPreview] = useState<{
    valid: number;
    errors: number;
    errorRows?: { row: number; field: string; message: string }[];
  } | null>(null);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [isUploadingImport, setIsUploadingImport] = useState(false);
  const [isCommittingImport, setIsCommittingImport] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [selectedGradeId, setSelectedGradeId] = useState<string>("");
  const [selectedSectionId, setSelectedSectionId] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const fetchBalances = (page = 1, sectionId?: string, gradeId?: string, status?: string) => {
    setIsLoading(true);
    getInvoices(page, PAGE_SIZE, status, sectionId, gradeId)
      .then((res) => {
        const raw = res.items || [];
        setBalances(raw.map(invoiceToBalance));
        setTotalRecords(res.total || 0);
      })
      .catch(() => setBalances([]))
      .finally(() => setIsLoading(false));
  };

  const refresh = () => {
    const sectionId = selectedSectionId || undefined;
    const gradeId = !selectedSectionId && selectedGradeId ? selectedGradeId : undefined;
    fetchBalances(currentPage, sectionId, gradeId, API_STATUS[statusFilter]);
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

  // Fetch when page, class selection, or status filter changes
  useEffect(() => {
    const sectionId = selectedSectionId || undefined;
    const gradeId = !selectedSectionId && selectedGradeId ? selectedGradeId : undefined;
    fetchBalances(currentPage, sectionId, gradeId, API_STATUS[statusFilter]);
  }, [currentPage, selectedSectionId, selectedGradeId, statusFilter]);

  const filtered = useMemo(() => {
    let list = balances;
    if (statusFilter !== "All") list = list.filter((b) => b.status === statusFilter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((b) => b.studentName.toLowerCase().includes(q) || b.parentName.toLowerCase().includes(q));
    }
    return list;
  }, [balances, statusFilter, search]);

  const submittedCount = balances.filter((b) => b.status === "Submitted").length;

  async function approvePayment(id: string, submissionId?: string) {
    if (submissionId) {
      try {
        const res = await api.post(`/finance/submissions/${submissionId}/review`, { approved: true });
        console.log('Approve response:', res);
        refresh();
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : 'Failed to approve payment';
        console.error('Approve error:', e);
        alert(`Error: ${msg}`);
      }
    } else {
      console.log('No submissionId found for invoice', id);
      setBalances((prev) => prev.map((b) => b.id === id ? { ...b, status: "Paid", amountPaid: b.amountDue } : b));
    }
    setExpandedId(null);
  }

  async function declinePayment(id: string, submissionId?: string) {
    if (submissionId) {
      try {
        const res = await api.post(`/finance/submissions/${submissionId}/review`, { approved: false });
        console.log('Decline response:', res);
        refresh();
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : 'Failed to decline payment';
        console.error('Decline error:', e);
        alert(`Error: ${msg}`);
      }
    } else {
      console.log('No submissionId found for invoice', id);
      setBalances((prev) => prev.map((b) => (b.id === id ? { ...b, status: "Pending" } : b)));
    }
    setExpandedId(null);
  }

  async function sendReminder(id: string) {
    try {
      await api.post(`/finance/invoices/reminders/send`, { invoiceId: id });
      setReminderSentIds((prev) => new Set([...prev, id]));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to send reminder';
      alert(`Error: ${msg}`);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) setImportFileName(file.name);
  }

  async function handleDownloadTemplate() {
    setIsDownloadingTemplate(true);
    setImportError(null);
    try {
      const response = await fetch("/api/atlas/finance/import/template", { credentials: "include" });
      if (!response.ok) throw new Error("Failed to download template");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "invoice_import_template.xlsx";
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

      const response = await fetch("/api/atlas/finance/import/preview", {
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

      setImportPreview({
        valid: preview.valid?.length ?? preview.totalCount ?? 0,
        errors: preview.errors?.length ?? 0,
        errorRows: preview.errors ?? [],
      });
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
      const formData = new FormData();
      formData.append("file", file);

      const previewResponse = await fetch("/api/atlas/finance/import/preview", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!previewResponse.ok) {
        const err = await previewResponse.json().catch(() => ({}));
        throw new Error(err.message || "Failed to process import");
      }

      const previewData = await previewResponse.json();
      const preview = previewData.data ?? previewData;

      const commitEndpoint = importMode === 'paymentConfirmation'
        ? "/api/atlas/finance/import/confirm-payments"
        : "/api/atlas/finance/import/commit";

      const commitResponse = await fetch(commitEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ valid: preview.valid, errors: preview.errors }),
        credentials: "include",
      });

      if (!commitResponse.ok) {
        const err = await commitResponse.json().catch(() => ({}));
        throw new Error(err.message || "Failed to commit import");
      }

      refresh();
      setShowImport(false);
      setImportPreview(null);
      setImportFileName(null);
    } catch (e) {
      setImportError(e instanceof Error ? e.message : "Failed to commit import");
    } finally {
      setIsCommittingImport(false);
    }
  }

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Outstanding Payments"
        subtitle="Review parent payment submissions and send reminders for pending balances."
        breadcrumbs={["Finance", "Outstanding Payments"]}
        actions={
          <button
            onClick={() => setShowImport((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
          >
            <FileSpreadsheet size={13} /> Import Excel
          </button>
        }
      />

      {submittedCount > 0 && (
        <div className="flex items-center gap-2.5 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3">
          <CheckCircle2 size={14} className="text-violet-600 shrink-0" />
          <p className="body-font text-xs font-semibold text-violet-800">
            {submittedCount} payment{submittedCount !== 1 ? "s" : ""} submitted by parents — awaiting your approval
          </p>
          <button onClick={() => setStatusFilter("Submitted")} className="ml-auto body-font text-[11px] font-semibold text-violet-700 hover:underline">
            Review now
          </button>
        </div>
      )}

      {showImport && (
        <SketchCard className="border border-zinc-200/70 bg-white">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="body-font text-xs font-semibold text-zinc-700">Import Balances from Excel</p>
              <p className="body-font text-[11px] text-zinc-400 mt-0.5">
                {importMode === 'invoice' 
                  ? 'Upload a spreadsheet with student ID, fee title, amount due, and due date.'
                  : 'Upload payment confirmation Excel to mark PENDING_VERIFICATION invoices as PAID.'}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setImportMode(importMode === 'invoice' ? 'paymentConfirmation' : 'invoice')}
                className="body-font text-[11px] text-zinc-500 border border-zinc-200 bg-white rounded-lg px-2 py-1 hover:bg-zinc-50"
              >
                {importMode === 'invoice' ? 'Switch to Confirm Payments' : 'Switch to New Invoices'}
              </button>
              <button
                onClick={handleDownloadTemplate}
                disabled={isDownloadingTemplate}
                className="inline-flex items-center gap-1 body-font text-[11px] text-[#427AB5] hover:underline shrink-0 disabled:opacity-50"
              >
                {isDownloadingTemplate ? <Loader2 size={11} className="animate-spin" /> : <Download size={11} />}
                {isDownloadingTemplate ? "Downloading..." : "Download template"}
              </button>
            </div>
          </div>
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
            <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3 space-y-2">
              <p className="body-font text-xs font-semibold text-zinc-700">Import Preview</p>
              <div className="flex gap-4 text-xs">
                <span className="text-emerald-700">
                  &check; {importPreview.valid} valid row{importPreview.valid !== 1 ? "s" : ""}
                </span>
                {importPreview.errors > 0 && (
                  <span className="text-rose-600">
                    &cross; {importPreview.errors} error{importPreview.errors !== 1 ? "s" : ""}
                  </span>
                )}
              </div>
              {importPreview.errorRows && importPreview.errorRows.length > 0 && (
                <div className="max-h-32 overflow-y-auto space-y-1">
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
          onChange={(id) => { setSelectedGradeId(id); setCurrentPage(1); }}
          allLabel="All Grades"
        />
        {selectedGradeId && sections.length > 0 && (
          <div className="flex items-start gap-3">
            <span className="body-font text-[11px] font-semibold uppercase tracking-wide text-zinc-400 whitespace-nowrap pt-2.5 w-20 shrink-0 text-right">
              Section
            </span>
            <ChevronRight size={13} className="text-zinc-300 mt-2.5 shrink-0" />
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => { setSelectedSectionId(""); setCurrentPage(1); }}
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
                  onClick={() => { setSelectedSectionId(sec.id); setCurrentPage(1); }}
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

      {/* Search + status filter */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-48">
          <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
          <input
            value={search} onChange={(e) => setSearch(e.target.value)}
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

      <SketchCard className="border border-zinc-200/70 bg-white p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between">
          <p className="body-font text-xs text-zinc-400">
            {isLoading ? "Loading..." : `${filtered.length} record${filtered.length !== 1 ? "s" : ""}`}
          </p>
          {statusFilter !== "All" && (
            <button onClick={() => { setStatusFilter("All"); setCurrentPage(1); }} className="body-font text-[11px] text-zinc-400 hover:text-zinc-600 flex items-center gap-1">
              <X size={10} /> Clear filter
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-175 text-left">
            <thead>
              <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                <th className="px-4 py-3">Student / Parent</th>
                <th className="px-4 py-3">Class</th>
                <th className="px-4 py-3">Fee Item</th>
                <th className="px-4 py-3 text-right">Amount Due</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 w-36" />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center body-font text-xs text-zinc-400">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center body-font text-xs text-zinc-400">No balances match your filters.</td></tr>
              ) : (
                filtered.map((b) => (
                  <React.Fragment key={b.id}>
                    <tr
                      className={cn(
                        "border-b border-zinc-100 text-sm text-zinc-700 transition-colors",
                        b.status === "Submitted" ? "bg-violet-50/40 hover:bg-violet-50/70" : "hover:bg-zinc-50",
                      )}
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#1A1020]">{b.studentName}</p>
                        <p className="text-xs text-zinc-400">{b.parentName} &middot; {b.parentPhone}</p>
                      </td>
                      <td className="px-4 py-3">{b.classroomName}</td>
                      <td className="px-4 py-3 text-zinc-600">{b.feeItemName}</td>
                      <td className="px-4 py-3 text-right font-semibold text-[#1A1020]">{fmtAmt(b.amountDue, b.currency)}</td>
                      <td className="px-4 py-3 text-right text-zinc-500">{fmtAmt(b.amountPaid, b.currency)}</td>
                      <td className="px-4 py-3">{fmtDate(b.dueDate)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <StatusBadge s={b.status} />
                          {b.status === "Promise" && b.promiseDate && (
                            <span className="body-font text-[10px] text-blue-500">by {fmtDate(b.promiseDate)}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5 flex-wrap">
                          {b.status === "Submitted" && (
                            <button
                              onClick={() => setExpandedId(expandedId === b.id ? null : b.id)}
                              className="body-font text-[11px] font-semibold text-violet-700 border border-violet-200 bg-violet-50 rounded-lg px-2 py-1 hover:bg-violet-100 transition-colors"
                            >Review</button>
                          )}
                          {(b.status === "Pending" || b.status === "Overdue" || b.status === "Partial" || b.status === "Promise") && (
                            <button
                              onClick={() => sendReminder(b.id)} disabled={reminderSentIds.has(b.id)}
                              className={cn("body-font text-[11px] font-semibold border rounded-lg px-2 py-1 transition-colors",
                                reminderSentIds.has(b.id) ? "border-zinc-200 bg-zinc-50 text-zinc-300 cursor-default" : "border-zinc-200 text-zinc-500 hover:bg-zinc-50")}
                            >
                              {reminderSentIds.has(b.id) ? "Reminded" : "Remind"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {b.status === "Submitted" && expandedId === b.id && (
                      <tr className="border-b border-violet-100 bg-violet-50/60">
                        <td colSpan={8} className="px-6 py-4">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <p className="body-font text-xs font-semibold text-violet-900 mb-1">Parent note</p>
                              <p className="body-font text-sm text-zinc-700">{b.parentNote || "No note provided."}</p>
                            </div>
                            <div className="flex gap-2 shrink-0">
                              <button onClick={() => declinePayment(b.id, b.submissionId)} className="body-font text-xs font-semibold text-zinc-500 border border-zinc-200 bg-white rounded-lg px-3 py-1.5 hover:bg-zinc-50 transition-colors">Decline</button>
                              <button onClick={() => approvePayment(b.id, b.submissionId)} className="body-font text-xs font-semibold text-white bg-emerald-600 rounded-lg px-3 py-1.5 hover:bg-emerald-700 transition-colors">Approve Payment</button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SketchCard>

      {/* Pagination */}
      {totalRecords > PAGE_SIZE && (
        <div className="flex justify-center items-center gap-2 mt-4">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-3 py-1.5 body-font text-xs font-semibold border border-zinc-200 rounded-lg disabled:opacity-50"
          >
            Previous
          </button>
          <span className="body-font text-xs text-zinc-500">
            Page {currentPage} of {Math.ceil(totalRecords / PAGE_SIZE)}
          </span>
          <button
            onClick={() => setCurrentPage(p => p + 1)}
            disabled={currentPage * PAGE_SIZE >= totalRecords}
            className="px-3 py-1.5 body-font text-xs font-semibold border border-zinc-200 rounded-lg disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}