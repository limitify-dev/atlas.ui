"use client";

import { useEffect, useState } from "react";
import { ListSkeleton } from "@/components/ui/Skeletons";
import { MessageSquare, Bug, Lightbulb, AlertCircle, HelpCircle, CheckCircle2, Eye, Flag } from "lucide-react";
import { api } from "@/lib/api";

interface FeedbackItem {
  id: string;
  tenantId: string;
  category: string;
  message: string;
  status: string;
  priority: string;
  plannedRelease?: string | null;
  createdAt: string;
  resolvedAt?: string;
  user: { id: string; name: string; role: string };
  tenant: { id: string; name: string; slug: string };
}

interface FeedbackStats {
  total: number;
  byStatus: { status: string; _count: { _all: number } }[];
  byCategory: { category: string; _count: { _all: number } }[];
}

const CATEGORY_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  BUG:        { label: "Bug",        icon: Bug,         color: "text-rose-500" },
  SUGGESTION: { label: "Suggestion", icon: Lightbulb,   color: "text-amber-500" },
  COMPLAINT:  { label: "Complaint",  icon: AlertCircle, color: "text-orange-500" },
  OTHER:      { label: "Other",      icon: HelpCircle,  color: "text-zinc-400" },
};

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  NEW:      { label: "New",      bg: "bg-blue-50",    text: "text-blue-700" },
  REVIEWED: { label: "Reviewed", bg: "bg-zinc-100",   text: "text-zinc-600" },
  RESOLVED: { label: "Resolved", bg: "bg-emerald-50", text: "text-emerald-700" },
};

const PRIORITY_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  LOW:    { label: "Low",    bg: "bg-zinc-100",   text: "text-zinc-500" },
  MEDIUM: { label: "Medium", bg: "bg-amber-50",   text: "text-amber-700" },
  HIGH:   { label: "High",   bg: "bg-rose-50",    text: "text-rose-700" },
};
const PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;

function PriorityBadge({ priority }: { priority: string }) {
  const cfg = PRIORITY_CONFIG[priority] ?? PRIORITY_CONFIG.MEDIUM;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${cfg.bg} ${cfg.text}`}>
      <Flag size={9} /> {cfg.label}
    </span>
  );
}

function CategoryBadge({ category }: { category: string }) {
  const cfg = CATEGORY_CONFIG[category] ?? CATEGORY_CONFIG.OTHER;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 body-font text-[11px] font-medium ${cfg.color}`}>
      <Icon size={11} strokeWidth={2} />
      {cfg.label}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.NEW;
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${cfg.bg} ${cfg.text}`}>
      {cfg.label}
    </span>
  );
}

const STATUS_FILTERS = ["ALL", "NEW", "REVIEWED", "RESOLVED"] as const;
const CATEGORY_FILTERS = ["ALL", "BUG", "SUGGESTION", "COMPLAINT", "OTHER"] as const;
type StatusFilter = typeof STATUS_FILTERS[number];
type CategoryFilter = typeof CATEGORY_FILTERS[number];

export default function StudioFeedbackPage() {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [stats, setStats] = useState<FeedbackStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("ALL");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [releaseDraft, setReleaseDraft] = useState<Record<string, string>>({});

  const load = () => {
    setIsLoading(true);
    setLoadError(false);
    const params: Record<string, string> = {};
    if (statusFilter !== "ALL") params.status = statusFilter;
    if (categoryFilter !== "ALL") params.category = categoryFilter;
    api.get<FeedbackItem[]>("/studio/feedback", params)
      .then((r) => setItems(Array.isArray(r.data) ? r.data : []))
      .catch(() => setLoadError(true))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => { load(); }, [statusFilter, categoryFilter]);
  useEffect(() => {
    api.get<FeedbackStats>("/studio/feedback/stats")
      .then((r) => setStats(r.data))
      .catch(() => {});
  }, []);

  const counts = STATUS_FILTERS.reduce((acc, f) => {
    acc[f] = f === "ALL" ? items.length : items.filter((i) => i.status === f).length;
    return acc;
  }, {} as Record<StatusFilter, number>);

  async function handleTriage(id: string, patch: { status?: string; priority?: string; plannedRelease?: string }) {
    await api.patch(`/studio/feedback/${id}`, patch);
    load();
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="atlas-font text-xl font-black text-[#1A1020] tracking-tight">Feedback Inbox</h1>
          <p className="body-font text-sm text-zinc-400 mt-0.5">Monitor, triage, and plan releases from tenant feedback.</p>
        </div>
        {stats && (
          <div className="flex items-center gap-4 shrink-0">
            {stats.byCategory.map((c) => {
              const cfg = CATEGORY_CONFIG[c.category] ?? CATEGORY_CONFIG.OTHER;
              const Icon = cfg.icon;
              return (
                <div key={c.category} className="flex items-center gap-1.5">
                  <Icon size={12} className={cfg.color} />
                  <span className="body-font text-xs font-semibold text-[#1A1020]">{c._count._all}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="space-y-2">
        <div className="flex gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={`px-3 py-1 rounded-full body-font text-xs font-medium transition-all ${
                statusFilter === f ? "bg-[#0F0A18] text-white" : "bg-white border border-zinc-200 text-zinc-500 hover:bg-zinc-50"
              }`}
            >
              {f === "ALL" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()}
              <span className="ml-1 opacity-50">{counts[f]}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-1.5">
          {CATEGORY_FILTERS.map((f) => {
            const cfg = f === "ALL" ? null : CATEGORY_CONFIG[f];
            return (
              <button
                key={f}
                onClick={() => setCategoryFilter(f)}
                className={`px-3 py-1 rounded-full body-font text-xs font-medium transition-all ${
                  categoryFilter === f ? "bg-zinc-800 text-white" : "bg-white border border-zinc-200 text-zinc-500 hover:bg-zinc-50"
                }`}
              >
                {f === "ALL" ? "All categories" : cfg?.label ?? f}
              </button>
            );
          })}
        </div>
      </div>

      {/* Feedback list */}
      <div className="bg-white border border-zinc-100 rounded-xl overflow-hidden">
        {isLoading ? (
          <ListSkeleton rows={5} showAvatar={false} className="p-4" />
        ) : loadError ? (
          <div className="py-14 text-center">
            <AlertCircle size={28} className="mx-auto text-rose-200 mb-3" />
            <p className="body-font text-sm text-rose-500">Couldn't load feedback. Try refreshing.</p>
          </div>
        ) : items.length === 0 ? (
          <div className="py-14 text-center">
            <MessageSquare size={28} className="mx-auto text-zinc-200 mb-3" />
            <p className="body-font text-sm text-zinc-400">No feedback found.</p>
          </div>
        ) : (
          <ul>
            {items.map((item, idx) => (
              <li
                key={item.id}
                className={`border-zinc-50 ${idx > 0 ? "border-t" : ""}`}
              >
                {/* Row summary */}
                <button
                  onClick={() => setExpanded(expanded === item.id ? null : item.id)}
                  className="w-full flex items-start gap-4 px-4 py-3.5 text-left hover:bg-zinc-50/50 transition-colors"
                >
                  <div className="shrink-0 w-4">
                    <CategoryBadge category={item.category} />
                  </div>
                  <div className="flex-1 min-w-0 mt-8">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="body-font text-xs font-semibold text-[#1A1020]">{item.user?.name ?? "—"}</p>
                      <span className="text-zinc-200">·</span>
                      <p className="body-font text-[10px] text-zinc-400">{item.tenant?.name}</p>
                      <span className="text-zinc-200">·</span>
                      <p className="body-font text-[10px] text-zinc-400">
                        {new Date(item.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </p>
                    </div>
                    <p className="body-font text-xs text-zinc-600 truncate">{item.message}</p>
                  </div>
                  <div className="shrink-0 flex items-center gap-2">
                    <PriorityBadge priority={item.priority} />
                    {item.plannedRelease && (
                      <span className="body-font text-[10px] font-medium text-zinc-400 bg-zinc-50 border border-zinc-200 rounded-full px-2 py-0.5">
                        {item.plannedRelease}
                      </span>
                    )}
                    <StatusBadge status={item.status} />
                    <Eye size={11} className={`text-zinc-300 transition-transform ${expanded === item.id ? "rotate-180" : ""}`} />
                  </div>
                </button>

                {/* Expanded detail */}
                {expanded === item.id && (
                  <div className="px-4 pb-4 bg-zinc-50/50 border-t border-zinc-100 space-y-3">
                    <p className="body-font text-xs text-zinc-600 pt-3 leading-relaxed whitespace-pre-wrap">{item.message}</p>

                    <div className="flex items-center gap-2">
                      <span className="body-font text-[10px] text-zinc-400 w-16 shrink-0">Status</span>
                      {item.status !== "REVIEWED" && (
                        <button
                          onClick={() => handleTriage(item.id, { status: "REVIEWED" })}
                          className="inline-flex items-center gap-1 body-font text-[11px] font-medium text-zinc-600 hover:text-zinc-900"
                        >
                          <Eye size={10} /> Mark reviewed
                        </button>
                      )}
                      {item.status !== "RESOLVED" && (
                        <button
                          onClick={() => handleTriage(item.id, { status: "RESOLVED" })}
                          className="inline-flex items-center gap-1 body-font text-[11px] font-medium text-emerald-600 hover:text-emerald-800"
                        >
                          <CheckCircle2 size={10} /> Mark resolved
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="body-font text-[10px] text-zinc-400 w-16 shrink-0">Priority</span>
                      <div className="flex gap-1">
                        {PRIORITIES.map((p) => (
                          <button
                            key={p}
                            onClick={() => handleTriage(item.id, { priority: p })}
                            className={`px-2 py-0.5 rounded-full body-font text-[10px] font-semibold transition-all ${
                              item.priority === p
                                ? `${PRIORITY_CONFIG[p].bg} ${PRIORITY_CONFIG[p].text} ring-1 ring-inset ring-current`
                                : "bg-white border border-zinc-200 text-zinc-400 hover:bg-zinc-50"
                            }`}
                          >
                            {PRIORITY_CONFIG[p].label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="body-font text-[10px] text-zinc-400 w-16 shrink-0">Release</span>
                      <input
                        value={releaseDraft[item.id] ?? item.plannedRelease ?? ""}
                        onChange={(e) => setReleaseDraft((d) => ({ ...d, [item.id]: e.target.value }))}
                        onBlur={(e) => {
                          const val = e.target.value.trim();
                          if (val !== (item.plannedRelease ?? "")) handleTriage(item.id, { plannedRelease: val });
                        }}
                        placeholder="e.g. v1.2 or Backlog"
                        className="rounded-lg border border-zinc-200 bg-white px-2 py-1 body-font text-[11px] outline-none focus:border-zinc-400 w-40"
                      />
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
