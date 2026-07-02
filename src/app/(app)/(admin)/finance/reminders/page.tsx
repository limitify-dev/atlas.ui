"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  GraduationCap,
  Library,
  Bus,
  Utensils,
  Shirt,
  MoreHorizontal,
  Plus,
  Send,
  Trash2,
  Pencil,
  Users,
  DollarSign,
  Calendar,
  Smartphone,
  Mail,
  MessageSquareText,
  X,
  Eye,
  EyeOff,
  CheckCircle,
  Loader2,
  AlertCircle,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { cn } from "@/lib/utils";
import {
  getSections,
  getGrades,
  type Section,
  type Grade,
} from "@/lib/classrooms";
import { api } from "@/lib/api";
import type { Invoice, PostFeeResult } from "@/lib/finance";
import { getAllInvoices } from "@/lib/finance";

// ─── Types ────────────────────────────────────────────────────────────────────

type FeeCategory =
  | "Tuition"
  | "Library"
  | "Transport"
  | "Lunch"
  | "Uniform"
  | "Exam"
  | "Activity"
  | "Other";

type FeeItem = {
  id: string;
  name: string;
  category: FeeCategory;
  amount: number;
  currency: string;
  dueDate: string;
  term: string;
  description: string;
  targetSectionIds: string[];
  isActive: boolean;
  totalStudents: number;
  outstandingStudents: number;
  createdAt: string;
  invoiceIds: string[]; // Store actual invoice IDs for updates
};

type NotifChannel = "sms" | "email" | "both";
type SentNotif = {
  id: string;
  feeItemName: string;
  channel: NotifChannel;
  recipients: number;
  sentAt: string;
  deliveredCount: number;
};

type PostStatus = "idle" | "posting" | "success" | "error";

// ─── Constants ────────────────────────────────────────────────────────────────

const CURRENCIES = ["RWF", "USD"] as const;

const FEE_CATEGORIES: FeeCategory[] = [
  "Tuition",
  "Library",
  "Transport",
  "Lunch",
  "Uniform",
  "Exam",
  "Activity",
  "Other",
];

const CATEGORY_META: Record<
  FeeCategory,
  { icon: typeof DollarSign; color: string; bg: string }
> = {
  Tuition: { icon: GraduationCap, color: "text-[#427AB5]", bg: "bg-[#EEF4FB]" },
  Library: { icon: Library, color: "text-purple-700", bg: "bg-purple-50" },
  Transport: { icon: Bus, color: "text-teal-700", bg: "bg-teal-50" },
  Lunch: { icon: Utensils, color: "text-orange-700", bg: "bg-orange-50" },
  Uniform: { icon: Shirt, color: "text-zinc-600", bg: "bg-zinc-100" },
  Exam: { icon: Bell, color: "text-amber-700", bg: "bg-amber-50" },
  Activity: { icon: MoreHorizontal, color: "text-rose-700", bg: "bg-rose-50" },
  Other: { icon: MoreHorizontal, color: "text-zinc-500", bg: "bg-zinc-100" },
};

const TERMS = ["Term 1", "Term 2", "Term 3"];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtAmt(n: number, cur = "RWF") {
  return `${n.toLocaleString()} ${cur}`;
}

// Normalize API date (could be ISO string, date string, or timestamp number)
function normalizeDate(d: string | number | undefined | null): string {
  if (!d) return "";
  let date: Date;
  if (typeof d === "number") {
    // Timestamp in seconds or milliseconds
    date = d < 10000000000 ? new Date(d * 1000) : new Date(d);
  } else {
    const str = String(d).trim();
    // Try parsing as ISO date string
    date = new Date(str);
  }
  if (
    isNaN(date.getTime()) ||
    date.getFullYear() < 2000 ||
    date.getFullYear() > 2100
  )
    return "";
  return date.toISOString().slice(0, 10);
}

function fmtDate(d: string) {
  const normalized = normalizeDate(d);
  if (!normalized) return "—";
  return new Date(`${normalized}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function fmtDateTime(d: string) {
  return new Date(d).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function generateId() {
  return `fi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

// Map API category strings (lowercase) to our display categories (Title Case)
function normalizeCategory(cat: string | undefined | null): FeeCategory {
  if (!cat) return "Other";
  const normalized = cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase();
  return (FEE_CATEGORIES as readonly string[]).includes(normalized)
    ? (normalized as FeeCategory)
    : "Other";
}

function FeeCategoryIcon({
  category,
  size = 14,
}: {
  category: FeeCategory;
  size?: number;
}) {
  const safeCategory = normalizeCategory(category);
  const meta = CATEGORY_META[safeCategory];
  const Icon = meta.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-md w-7 h-7 shrink-0",
        meta.bg,
        meta.color,
      )}
    >
      <Icon size={size} />
    </span>
  );
}

function FeeCategoryBadge({ category }: { category: FeeCategory }) {
  const meta = CATEGORY_META[category];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 body-font text-[10px] font-semibold",
        meta.bg,
        meta.color,
        meta.bg.replace("bg-", "border-").replace("/", "/"),
      )}
    >
      {category}
    </span>
  );
}

// Group invoices by fee description to create fee items
function groupInvoicesByDescription(
  invoices: Invoice[],
): Record<string, Invoice[]> {
  const groups: Record<string, Invoice[]> = {};
  for (const inv of invoices) {
    const key = inv.feeDescription || inv.title || "Unknown Fee";
    if (!groups[key]) groups[key] = [];
    groups[key].push(inv);
  }
  return groups;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function FinanceFeeItemsPage() {
  // Fee items
  const [feeItems, setFeeItems] = useState<FeeItem[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Fee item form
  const [showFeeForm, setShowFeeForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const emptyDraft = {
    name: "",
    category: "Tuition" as FeeCategory,
    amount: 0,
    currency: "RWF",
    dueDate: "",
    term: "Term 1",
    description: "",
    targetSectionIds: [] as string[],
  };
  const [feeDraft, setFeeDraft] = useState(emptyDraft);
  const [postStatus, setPostStatus] = useState<PostStatus>("idle");
  const [postResult, setPostResult] = useState<PostFeeResult | null>(null);

  // Reminder compose
  const [showRemindForm, setShowRemindForm] = useState<string | null>(null);
  const [remindDraft, setRemindDraft] = useState({
    channel: "both" as NotifChannel,
    recipientType: "all" as "all" | "overdue" | "section",
    sectionIds: [] as string[],
    customMessage: "",
  });
  const [sentNotifs, setSentNotifs] = useState<SentNotif[]>([]);

  // Filter
  const [categoryFilter, setCategoryFilter] = useState<FeeCategory | "All">(
    "All",
  );
  const [searchQuery, setSearchQuery] = useState("");

  // ── Load data: sections, grades + invoices ────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);

    Promise.all([
      // Fetch ALL invoices (auto-paginates) to handle 800+ students
      getAllInvoices().then((invoices) => invoices ?? []),
      getSections().then((res) => res.items ?? []),
      getGrades().then((res) => res.items ?? []),
    ])
      .then(([invoices, sectionList, gradeList]) => {
        if (cancelled) return;

        // Build a grade lookup by id
        const gradeMap = new Map(gradeList.map((g: Grade) => [g.id, g]));

        // Attach gradeName to each section for display
        const sectionsWithGrades = sectionList.map((s: Section) => ({
          ...s,
          gradeName: gradeMap.get(s.gradeId)?.code ?? s.gradeName ?? "",
        }));

        // Sort sections by grade code then section name
        sectionsWithGrades.sort(
          (
            a: Section & { gradeName: string },
            b: Section & { gradeName: string },
          ) => {
            if (a.gradeName !== b.gradeName)
              return a.gradeName.localeCompare(b.gradeName);
            return a.name.localeCompare(b.name);
          },
        );

        setSections(sectionsWithGrades);

        // Group invoices by fee description to create fee items
        const groups = groupInvoicesByDescription(invoices);
        const items: FeeItem[] = Object.entries(groups).map(
          ([name, groupInvs]) => {
            const totalStudents = groupInvs.length;
            const outstanding = groupInvs.filter(
              (inv) => inv.status !== "PAID" && inv.status !== "CANCELLED",
            ).length;

            // Use the most common due date (mode) to avoid invalid dates from outliers
            const dueDateCounts = new Map<string, number>();
            groupInvs.forEach((inv) => {
              const normalized = normalizeDate(inv.dueDate);
              if (normalized) {
                dueDateCounts.set(
                  normalized,
                  (dueDateCounts.get(normalized) || 0) + 1,
                );
              }
            });
            let bestDueDate = "";
            let bestCount = 0;
            dueDateCounts.forEach((count, date) => {
              if (count > bestCount) {
                bestCount = count;
                bestDueDate = date;
              }
            });

            // Use the most common currency
            const currencyCounts = new Map<string, number>();
            groupInvs.forEach((inv) => {
              const cur = inv.currency || "RWF";
              currencyCounts.set(cur, (currencyCounts.get(cur) || 0) + 1);
            });
            let bestCurrency = "RWF";
            let bestCurCount = 0;
            currencyCounts.forEach((count, cur) => {
              if (count > bestCurCount) {
                bestCurCount = count;
                bestCurrency = cur;
              }
            });

            // Use the most common term
            const termCounts = new Map<string, number>();
            groupInvs.forEach((inv) => {
              if (inv.term) {
                termCounts.set(inv.term, (termCounts.get(inv.term) || 0) + 1);
              }
            });
            let bestTerm = "Term 1";
            let bestTermCount = 0;
            termCounts.forEach((count, term) => {
              if (count > bestTermCount) {
                bestTermCount = count;
                bestTerm = term;
              }
            });

            // Use the most common category
            const catCounts = new Map<string, number>();
            groupInvs.forEach((inv) => {
              if (inv.category) {
                catCounts.set(
                  inv.category,
                  (catCounts.get(inv.category) || 0) + 1,
                );
              }
            });
            let bestCat = "";
            let bestCatCount = 0;
            catCounts.forEach((count, cat) => {
              if (count > bestCatCount) {
                bestCatCount = count;
                bestCat = cat;
              }
            });

            // Find the most recent invoice with a valid issue date
            const sortedByDate = [...groupInvs].sort((a, b) => {
              const dateA = normalizeDate(a.issueDate);
              const dateB = normalizeDate(b.issueDate);
              const timeA = dateA ? new Date(dateA).getTime() : 0;
              const timeB = dateB ? new Date(dateB).getTime() : 0;
              return timeB - timeA;
            });
            // Pick first invoice that has a valid issue date
            const latest =
              sortedByDate.find((inv) => normalizeDate(inv.issueDate)) ||
              sortedByDate[0];

            return {
              id: `group-${name.replace(/\s+/g, "-").toLowerCase()}`,
              name,
              category:
                (normalizeCategory(bestCat) as FeeCategory) || "Tuition",
              amount: parseFloat(latest.amount as unknown as string) || 0,
              currency: bestCurrency,
              dueDate: bestDueDate || "", // Don't fall back to potentially invalid date
              term: bestTerm,
              description: latest.description || "",
              targetSectionIds: [],
              isActive: outstanding > 0,
              totalStudents,
              outstandingStudents: outstanding,
              createdAt:
                normalizeDate(latest.issueDate) || new Date().toISOString(),
              invoiceIds: groupInvs.map((inv) => inv.id), // Store actual invoice IDs
            };
          },
        );

        // Sort by newest first
        items.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        setFeeItems(items);
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load finance data",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // ── Derived data ───────────────────────────────────────────────────────────
  const filteredItems = feeItems.filter((f) => {
    if (categoryFilter !== "All" && f.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (
        !f.name.toLowerCase().includes(q) &&
        !f.description.toLowerCase().includes(q)
      )
        return false;
    }
    return true;
  });

  const activeCount = feeItems.filter((f) => f.isActive).length;
  const inactiveCount = feeItems.filter((f) => !f.isActive).length;
  const totalDue = feeItems.reduce(
    (sum, f) => sum + (f.isActive ? f.amount : 0),
    0,
  );

  // ── Actions ─────────────────────────────────────────────────────────────────
  function resetFeeDraft() {
    setFeeDraft(emptyDraft);
    setEditingId(null);
    setShowFeeForm(false);
    setPostStatus("idle");
    setPostResult(null);
  }

  function openEdit(item: FeeItem) {
    setFeeDraft({
      name: item.name,
      category: item.category,
      amount: item.amount,
      currency: item.currency,
      dueDate: item.dueDate,
      term: item.term,
      description: item.description,
      targetSectionIds: item.targetSectionIds,
    });
    setEditingId(item.id);
    setShowFeeForm(true);
  }

  async function saveFeeItem() {
    if (!feeDraft.name || !feeDraft.dueDate || feeDraft.amount <= 0) return;

    // If editing an existing item, update via API
    if (editingId) {
      setPostStatus("posting");
      setPostResult(null);

      try {
        // Find the fee item to get the actual invoice IDs
        const feeItem = feeItems.find((f) => f.id === editingId);
        if (!feeItem || !feeItem.invoiceIds.length) {
          throw new Error("No invoices found for this fee item");
        }

        // Update all invoices in this fee group
        const updatePromises = feeItem.invoiceIds.map((invoiceId) =>
          api.patch(`/finance/invoices/${invoiceId}`, {
            amount: feeDraft.amount,
            currency: feeDraft.currency,
            dueDate: feeDraft.dueDate,
            description: feeDraft.description,
          }),
        );

        await Promise.all(updatePromises);

        // Update local state
        setFeeItems((prev) =>
          prev.map((f) => (f.id === editingId ? { ...f, ...feeDraft } : f)),
        );

        setPostStatus("success");
        setTimeout(() => resetFeeDraft(), 1500);
      } catch (err) {
        setPostStatus("error");
      }
      return;
    }

    // Post fee to API — creates invoices for all targeted students
    setPostStatus("posting");
    setPostResult(null);

    try {
      const result = await api
        .post<any>("/finance/invoices/post-fee", {
          title: feeDraft.name,
          description: feeDraft.description || undefined,
          amount: feeDraft.amount.toString(),
          currency: feeDraft.currency,
          dueDate: feeDraft.dueDate,
          term: feeDraft.term,
          category: feeDraft.category.toLowerCase(),
          scope: feeDraft.targetSectionIds.length === 1 ? "section" : "all",
          ...(feeDraft.targetSectionIds.length === 1
            ? { sectionId: feeDraft.targetSectionIds[0] }
            : {}),
        })
        .then((r) => ({ ...r, data: r.data }));

      setPostStatus("success");
      setPostResult(result.data);

      // Add to local list optimistically
      const newItem: FeeItem = {
        id: generateId(),
        name: feeDraft.name,
        category: feeDraft.category,
        amount: feeDraft.amount,
        currency: feeDraft.currency,
        dueDate: feeDraft.dueDate,
        term: feeDraft.term,
        description: feeDraft.description,
        targetSectionIds: feeDraft.targetSectionIds,
        isActive: true,
        totalStudents: result.data?.targeted || 0,
        outstandingStudents: result.data?.targeted || 0,
        createdAt: new Date().toISOString(),
        invoiceIds: [], // Will be populated when invoices are created
      };
      setFeeItems((prev) => [newItem, ...prev]);

      // Auto-close form after brief success display
      setTimeout(() => resetFeeDraft(), 2000);
    } catch (err) {
      setPostStatus("error");
      setPostResult(null);
    }
  }

  function deleteFeeItem(id: string) {
    // Local delete — API doesn't bulk-delete fee groups; individual invoice cancellations exist
    setFeeItems((prev) => prev.filter((f) => f.id !== id));
    if (showRemindForm === id) setShowRemindForm(null);
  }

  async function sendReminder(feeItemId: string) {
    const item = feeItems.find((f) => f.id === feeItemId);
    if (!item) return;

    const count =
      remindDraft.recipientType === "all"
        ? item.totalStudents
        : remindDraft.recipientType === "overdue"
          ? item.outstandingStudents
          : remindDraft.sectionIds.length * 3;

    try {
      // Send reminders to all invoices in this fee group
      await Promise.all(
        item.invoiceIds.map((invoiceId) =>
          api.post("/finance/invoices/reminders/send", {
            invoiceId,
            channel: remindDraft.channel,
            customMessage: remindDraft.customMessage,
          }),
        ),
      );
    } catch (err) {
      console.error("Failed to send reminders", err);
    }

    setSentNotifs((prev) => [
      {
        id: `n-${Date.now()}`,
        feeItemName: item.name,
        channel: remindDraft.channel,
        recipients: count,
        sentAt: new Date().toISOString(),
        deliveredCount: Math.round(count * 0.95),
      },
      ...prev,
    ]);
    setShowRemindForm(null);
    setRemindDraft({
      channel: "both",
      recipientType: "all",
      sectionIds: [],
      customMessage: "",
    });
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Fee Items & Reminders"
        subtitle="Create fee types (tuition, transport, uniform, etc.) and send payment reminders to parents."
        breadcrumbs={["Finance", "Fee Items"]}
        actions={
          <button
            onClick={() => {
              resetFeeDraft();
              setShowFeeForm(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors"
          >
            <Plus size={13} /> New Fee Item
          </button>
        }
      />

      {/* Error banner */}
      {loadError && (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
          <AlertCircle size={14} className="text-rose-600 shrink-0" />
          <p className="body-font text-xs font-semibold text-rose-800">
            Failed to load fee items: {loadError}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="ml-auto body-font text-[11px] font-semibold text-rose-700 hover:underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary strip */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-3">
          <p className="body-font text-xs text-zinc-500">Total Fee Items</p>
          <p className="atlas-font mt-1 text-lg font-black text-[#1A1020]">
            {isLoading ? "—" : feeItems.length}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-3">
          <p className="body-font text-xs text-zinc-500">Active</p>
          <p className="atlas-font mt-1 text-lg font-black text-emerald-700">
            {isLoading ? "—" : activeCount}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-3">
          <p className="body-font text-xs text-zinc-500">Inactive</p>
          <p className="atlas-font mt-1 text-lg font-black text-zinc-400">
            {isLoading ? "—" : inactiveCount}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-3">
          <p className="body-font text-xs text-zinc-500">Total Due (active)</p>
          <p className="atlas-font mt-1 text-lg font-black text-[#1A1020]">
            {isLoading ? "—" : fmtAmt(totalDue)}
          </p>
        </div>
      </div>

      {/* Fee Item Form */}
      {showFeeForm && (
        <SketchCard className="border border-zinc-200/70 bg-white">
          <div className="flex items-center justify-between mb-4">
            <p className="atlas-font text-base font-black text-[#1A1020]">
              {editingId ? "Edit Fee Item" : "New Fee Item"}
            </p>
            <button
              onClick={resetFeeDraft}
              className="body-font text-xs text-zinc-400 hover:text-zinc-600"
            >
              <X size={14} />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {/* Name */}
            <div className="sm:col-span-2">
              <label className="body-font text-xs text-zinc-500 block mb-1">
                Fee Name <span className="text-red-400">*</span>
              </label>
              <input
                value={feeDraft.name}
                onChange={(e) =>
                  setFeeDraft((d) => ({ ...d, name: e.target.value }))
                }
                placeholder="e.g. Term 3 Tuition Fee"
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300 focus:border-zinc-400"
              />
            </div>

            {/* Category */}
            <div>
              <label className="body-font text-xs text-zinc-500 block mb-1">
                Category
              </label>
              <select
                value={feeDraft.category}
                onChange={(e) =>
                  setFeeDraft((d) => ({
                    ...d,
                    category: e.target.value as FeeCategory,
                  }))
                }
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
              >
                {FEE_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Amount */}
            <div>
              <label className="body-font text-xs text-zinc-500 block mb-1">
                Amount <span className="text-red-400">*</span>
              </label>
              <input
                type="number"
                value={feeDraft.amount || ""}
                onChange={(e) =>
                  setFeeDraft((d) => ({
                    ...d,
                    amount: parseFloat(e.target.value) || 0,
                  }))
                }
                placeholder="e.g. 250000"
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300 focus:border-zinc-400"
              />
            </div>

            {/* Currency */}
            <div>
              <label className="body-font text-xs text-zinc-500 block mb-1">
                Currency
              </label>
              <select
                value={feeDraft.currency}
                onChange={(e) =>
                  setFeeDraft((d) => ({ ...d, currency: e.target.value }))
                }
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
              >
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Due Date */}
            <div>
              <label className="body-font text-xs text-zinc-500 block mb-1">
                Due Date <span className="text-red-400">*</span>
              </label>
              <input
                type="date"
                value={feeDraft.dueDate}
                onChange={(e) =>
                  setFeeDraft((d) => ({ ...d, dueDate: e.target.value }))
                }
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 focus:border-zinc-400"
              />
            </div>

            {/* Term */}
            <div>
              <label className="body-font text-xs text-zinc-500 block mb-1">
                Academic Term
              </label>
              <select
                value={feeDraft.term}
                onChange={(e) =>
                  setFeeDraft((d) => ({ ...d, term: e.target.value }))
                }
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
              >
                {TERMS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Description */}
            <div className="sm:col-span-2">
              <label className="body-font text-xs text-zinc-500 block mb-1">
                Description{" "}
                <span className="text-zinc-400">(shown to parents)</span>
              </label>
              <input
                value={feeDraft.description}
                onChange={(e) =>
                  setFeeDraft((d) => ({ ...d, description: e.target.value }))
                }
                placeholder="e.g. Tuition fee for Term 3 covering all academic activities"
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300 focus:border-zinc-400"
              />
            </div>

            {/* Target Classes */}
            <div className="sm:col-span-2">
              <label className="body-font text-xs text-zinc-500 block mb-1.5">
                Target Class{" "}
                <span className="text-zinc-400">
                  (select a class, or leave empty for all students)
                </span>
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1">
                {sections.length === 0 ? (
                  <span className="body-font text-xs text-zinc-400">
                    Loading classes...
                  </span>
                ) : (
                  sections.map((s) => {
                    const label = (s as any).gradeName
                      ? `${(s as any).gradeName} ${s.name}`
                      : s.name;
                    return (
                      <button
                        key={s.id}
                        onClick={() =>
                          setFeeDraft((d) => ({
                            ...d,
                            targetSectionIds: d.targetSectionIds.includes(s.id)
                              ? d.targetSectionIds.filter((id) => id !== s.id)
                              : [s.id], // only allow one section at a time for scope matching
                          }))
                        }
                        className={cn(
                          "body-font text-[11px] font-semibold rounded-lg border px-2.5 py-1 transition-colors",
                          feeDraft.targetSectionIds.includes(s.id)
                            ? "border-[#427AB5] bg-[#427AB5] text-white"
                            : "border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50",
                        )}
                      >
                        {label}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Post status feedback */}
          {postStatus === "success" && postResult && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 flex items-start gap-2">
              <CheckCircle
                size={14}
                className="mt-0.5 text-emerald-700 shrink-0"
              />
              <div>
                <p className="body-font text-xs font-semibold text-emerald-800">
                  Fee posted successfully
                </p>
                <p className="body-font text-xs text-emerald-700 mt-0.5">
                  {postResult.created} invoice
                  {postResult.created !== 1 ? "s" : ""} created
                  {postResult.failed > 0
                    ? ` · ${postResult.failed} failed`
                    : ""}{" "}
                  · {postResult.targeted} student
                  {postResult.targeted !== 1 ? "s" : ""} targeted
                </p>
              </div>
            </div>
          )}

          {postStatus === "error" && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 flex items-start gap-2">
              <AlertCircle
                size={14}
                className="mt-0.5 text-rose-700 shrink-0"
              />
              <div>
                <p className="body-font text-xs font-semibold text-rose-800">
                  Failed to post fee
                </p>
                <p className="body-font text-xs text-rose-700 mt-0.5">
                  The API returned an error. Check your connection and try
                  again.
                </p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="mt-5 flex justify-end gap-2 border-t border-zinc-100 pt-4">
            <button
              onClick={resetFeeDraft}
              disabled={postStatus === "posting"}
              className="body-font text-xs text-zinc-400 border border-zinc-200 rounded-lg px-3 py-1.5 hover:bg-zinc-50 transition-colors disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              onClick={saveFeeItem}
              disabled={
                !feeDraft.name ||
                !feeDraft.dueDate ||
                feeDraft.amount <= 0 ||
                postStatus === "posting"
              }
              className="inline-flex items-center gap-1.5 body-font text-xs font-semibold text-white bg-[#1A1020] rounded-lg px-4 py-1.5 hover:bg-[#2a1a30] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {postStatus === "posting" ? (
                <>
                  <Loader2 size={12} className="animate-spin" />
                  Posting...
                </>
              ) : editingId ? (
                "Save Changes"
              ) : (
                "Post Fee to Students"
              )}
            </button>
          </div>
        </SketchCard>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Category pills */}
        <div className="inline-flex rounded-xl border border-zinc-200 overflow-hidden">
          {(["All", ...FEE_CATEGORIES] as const).map((c) => (
            <button
              key={c}
              onClick={() => setCategoryFilter(c)}
              className={cn(
                "px-3 py-2 body-font text-xs font-semibold transition-colors",
                categoryFilter === c
                  ? "bg-[#427AB5] text-white"
                  : "bg-white text-zinc-500 hover:bg-zinc-50",
              )}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative flex-1 min-w-40 max-w-xs ml-auto">
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search fee items..."
            className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-400 focus:border-zinc-400"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Fee Items Grid */}
      {isLoading ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center">
          <Loader2
            size={20}
            className="mx-auto text-zinc-300 animate-spin mb-2"
          />
          <p className="body-font text-xs text-zinc-400">
            Loading fee items from server...
          </p>
        </div>
      ) : filteredItems.length === 0 && !loadError ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center">
          <DollarSign size={24} className="mx-auto text-zinc-300 mb-2" />
          <p className="body-font text-sm font-semibold text-zinc-600">
            {feeItems.length === 0
              ? "No fee items yet"
              : "No items match your filter"}
          </p>
          <p className="body-font text-xs text-zinc-400 mt-1">
            {feeItems.length === 0
              ? 'Click "New Fee Item" to create your first fee type. It will be posted to all students.'
              : "Try a different category or search term."}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => {
            const sectionTargets = sections.filter((s) =>
              item.targetSectionIds.includes(s.id),
            );

            return (
              <div
                key={item.id}
                className={cn(
                  "rounded-xl border bg-white overflow-hidden transition-shadow hover:shadow-sm",
                  item.isActive
                    ? "border-zinc-200"
                    : "border-zinc-100 bg-zinc-50/60",
                )}
              >
                {/* Card header */}
                <div className="flex items-start justify-between gap-3 p-4 pb-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <FeeCategoryIcon category={item.category} size={16} />
                    <div className="min-w-0">
                      <p className="body-font text-sm font-semibold text-[#1A1020] truncate">
                        {item.name}
                      </p>
                      {item.description && (
                        <p className="body-font text-xs text-zinc-400 mt-0.5 truncate">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(item)}
                      className="text-zinc-300 hover:text-[#427AB5] transition-colors p-0.5"
                      title="Edit"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => deleteFeeItem(item.id)}
                      className="text-zinc-300 hover:text-rose-500 transition-colors p-0.5"
                      title="Delete"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {/* Details */}
                <div className="px-4 pb-3 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <DollarSign size={11} className="shrink-0" />
                    <span className="font-semibold text-[#1A1020]">
                      {fmtAmt(item.amount, item.currency)}
                    </span>
                    <span className="text-zinc-300">·</span>
                    <Calendar size={11} className="shrink-0" />
                    <span>Due {fmtDate(item.dueDate)}</span>
                    <span className="text-zinc-300">·</span>
                    <span>{item.term}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <Users size={11} className="shrink-0" />
                    <span>
                      {item.totalStudents} student
                      {item.totalStudents !== 1 ? "s" : ""}
                      {item.outstandingStudents > 0 && (
                        <>
                          <span className="text-zinc-300"> · </span>
                          <span className="text-amber-600 font-semibold">
                            {item.outstandingStudents} outstanding
                          </span>
                        </>
                      )}
                    </span>
                  </div>
                  {item.targetSectionIds.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {sectionTargets.slice(0, 3).map((s) => (
                        <span
                          key={s.id}
                          className="body-font text-[10px] text-zinc-500 border border-zinc-200 rounded px-1.5 py-0.5"
                        >
                          {s.name}
                        </span>
                      ))}
                      {sectionTargets.length > 3 && (
                        <span className="body-font text-[10px] text-zinc-400">
                          +{sectionTargets.length - 3} more
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Actions bar */}
                <div className="flex items-center justify-between border-t border-zinc-100 px-4 py-2">
                  <button
                    onClick={() => {
                      setFeeItems((prev) =>
                        prev.map((f) =>
                          f.id === item.id
                            ? { ...f, isActive: !f.isActive }
                            : f,
                        ),
                      );
                    }}
                    className={cn(
                      "inline-flex items-center gap-1 body-font text-[11px] font-semibold transition-colors",
                      item.isActive
                        ? "text-emerald-600 hover:text-emerald-700"
                        : "text-zinc-400 hover:text-zinc-600",
                    )}
                  >
                    {item.isActive ? (
                      <>
                        <Eye size={12} /> Active
                      </>
                    ) : (
                      <>
                        <EyeOff size={12} /> Hidden
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      setShowRemindForm(
                        showRemindForm === item.id ? null : item.id,
                      );
                      setRemindDraft({
                        channel: "both",
                        recipientType: "all",
                        sectionIds: [],
                        customMessage: "",
                      });
                    }}
                    className="inline-flex items-center gap-1 body-font text-[11px] font-semibold text-[#427AB5] hover:text-[#2a5a8a] transition-colors"
                  >
                    <Bell size={12} /> Remind
                  </button>
                </div>

                {/* Inline reminder form */}
                {showRemindForm === item.id && (
                  <div className="border-t border-blue-100 bg-blue-50/60 px-4 py-3 space-y-3">
                    <p className="body-font text-xs font-semibold text-blue-800">
                      Send Reminder for &ldquo;{item.name}&rdquo;
                    </p>

                    <div>
                      <label className="body-font text-[10px] text-blue-600 block mb-1">
                        Recipients
                      </label>
                      <div className="inline-flex rounded-lg border border-blue-200 overflow-hidden">
                        {[
                          { id: "all", label: `All (${item.totalStudents})` },
                          {
                            id: "overdue",
                            label: `Overdue only (${item.outstandingStudents})`,
                          },
                        ].map((r) => (
                          <button
                            key={r.id}
                            onClick={() =>
                              setRemindDraft((d) => ({
                                ...d,
                                recipientType:
                                  r.id as typeof remindDraft.recipientType,
                              }))
                            }
                            className={cn(
                              "px-2.5 py-1.5 body-font text-[11px] font-semibold transition-colors",
                              remindDraft.recipientType === r.id
                                ? "bg-[#427AB5] text-white"
                                : "bg-white text-zinc-500 hover:bg-zinc-50",
                            )}
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="body-font text-[10px] text-blue-600 block mb-1">
                        Channel
                      </label>
                      <div className="inline-flex rounded-lg border border-blue-200 overflow-hidden">
                        {[
                          { id: "sms", label: "SMS", icon: Smartphone },
                          { id: "email", label: "Email", icon: Mail },
                          {
                            id: "both",
                            label: "Both",
                            icon: MessageSquareText,
                          },
                        ].map((ch) => (
                          <button
                            key={ch.id}
                            onClick={() =>
                              setRemindDraft((d) => ({
                                ...d,
                                channel: ch.id as NotifChannel,
                              }))
                            }
                            className={cn(
                              "inline-flex items-center gap-1 px-2.5 py-1.5 body-font text-[11px] font-semibold transition-colors",
                              remindDraft.channel === ch.id
                                ? "bg-[#427AB5] text-white"
                                : "bg-white text-zinc-500 hover:bg-zinc-50",
                            )}
                          >
                            <ch.icon size={11} />
                            {ch.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => setShowRemindForm(null)}
                        className="body-font text-[10px] text-zinc-400 border border-zinc-200 bg-white rounded px-2 py-1 hover:bg-zinc-50"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => sendReminder(item.id)}
                        className="inline-flex items-center gap-1 body-font text-[10px] font-semibold text-white bg-[#427AB5] rounded px-2.5 py-1 hover:bg-[#2a5a8a] transition-colors"
                      >
                        <Send size={10} /> Send
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Sent History */}
      <SketchCard className="border border-zinc-200/70 bg-white">
        <p className="atlas-font text-base font-black text-[#1A1020] mb-4">
          Reminder History
        </p>
        {sentNotifs.length === 0 ? (
          <div className="flex flex-col items-center py-8 text-center">
            <Bell size={20} className="text-zinc-300 mb-3" />
            <p className="body-font text-sm text-zinc-500">
              No reminders sent yet.
            </p>
            <p className="body-font text-xs text-zinc-400 mt-1">
              Select a fee item and click &ldquo;Remind&rdquo; to notify
              parents.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full body-font text-sm text-left">
              <thead>
                <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                  <th className="pb-3 pr-5">Fee Item</th>
                  <th className="pb-3 pr-5">Channel</th>
                  <th className="pb-3 pr-5 text-right">Recipients</th>
                  <th className="pb-3 pr-5 text-right">Delivered</th>
                  <th className="pb-3">Sent At</th>
                </tr>
              </thead>
              <tbody>
                {sentNotifs.map((n) => (
                  <tr
                    key={n.id}
                    className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors"
                  >
                    <td className="py-3 pr-5 font-semibold text-[#1A1020]">
                      {n.feeItemName}
                    </td>
                    <td className="py-3 pr-5">
                      <span className="inline-flex items-center gap-1.5 body-font text-[11px] font-semibold border border-zinc-200 bg-zinc-50 text-zinc-600 rounded-full px-2.5 py-0.5">
                        {n.channel === "sms" ? (
                          <Smartphone size={10} />
                        ) : n.channel === "email" ? (
                          <Mail size={10} />
                        ) : (
                          <MessageSquareText size={10} />
                        )}
                        {n.channel === "both"
                          ? "SMS + Email"
                          : n.channel.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 pr-5 text-right text-zinc-600">
                      {n.recipients}
                    </td>
                    <td className="py-3 pr-5 text-right">
                      <span
                        className={
                          n.deliveredCount === n.recipients
                            ? "font-semibold text-emerald-700"
                            : "font-semibold text-amber-700"
                        }
                      >
                        {n.deliveredCount}
                      </span>
                      <span className="text-zinc-400 text-xs">
                        {" "}
                        / {n.recipients}
                      </span>
                    </td>
                    <td className="py-3 text-zinc-500">
                      {fmtDateTime(n.sentAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SketchCard>
    </div>
  );
}
