"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Lock,
  Plus,
  Settings2,
  Unlock,
  X,
} from "lucide-react";
import AcademicsActionButton from "@/components/admin/academics/shared/AcademicsActionButton";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import AcademicsStatusBadge from "@/components/admin/academics/shared/AcademicsStatusBadge";
import { api } from "@/lib/api";

// ─── Helpers & sub-components ─────────────────────────────────────────────────

function laneTone(state: LaneStatus) {
  if (state === "open") return "bg-[#EEF4FB] text-[#406AAF]";
  if (state === "risk") return "bg-amber-100 text-amber-700";
  if (state === "locked") return "bg-emerald-100 text-emerald-700";
  return "bg-zinc-100 text-zinc-500";
}

function AssigneeChip({ name }: { name: string }) {
  const initials = name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <span title={name} className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EEF4FB] body-font text-[10px] font-semibold text-[#406AAF]">
      {initials}
    </span>
  );
}

function MilestoneStatusDot({ status }: { status: MilestoneItem["status"] }) {
  const colors: Record<MilestoneItem["status"], string> = {
    "Not Started": "bg-zinc-300",
    "On Track": "bg-[#406AAF]",
    "At Risk": "bg-amber-500",
    "Overdue": "bg-rose-500",
    "Done": "bg-emerald-500",
  };
  return <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${colors[status]}`} />;
}

// ─── API types ────────────────────────────────────────────────────────────────
type AcademicTimeline = {
  id: string;
  name: string;
  type: string;
  academicYear: string;
  term?: string | null;
  startDate: string;
  endDate: string;
  status: 'DRAFT' | 'ACTIVE' | 'CLOSED' | 'CANCELLED';
  description?: string | null;
};

type LaneStatus = "open" | "risk" | "locked" | "done";

type MilestoneItem = {
  id: string;
  title: string;
  due: string;
  assignee: string;
  status: "Not Started" | "On Track" | "At Risk" | "Overdue" | "Done";
  notes: string;
};

export default function CalendarSettingsSketch() {
  const milestoneCounter = useRef(200);
  const [timelines, setTimelines] = useState<AcademicTimeline[]>([]);
  const [academicYears, setAcademicYears] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState<string>("");
  const [selectedTerm, setSelectedTerm] = useState<string>("");
  const [isRulesDialogOpen, setIsRulesDialogOpen] = useState(false);
  const [selectedWindowId, setSelectedWindowId] = useState<string | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [milestonesByWindow, setMilestonesByWindow] = useState<Record<string, MilestoneItem[]>>({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState("");
  const [newMilestoneDue, setNewMilestoneDue] = useState("");
  const [newMilestoneAssignee, setNewMilestoneAssignee] = useState("");
  const [newMilestoneNotes, setNewMilestoneNotes] = useState("");
  // Create window form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createType, setCreateType] = useState("GRADE_SUBMISSION");
  const [createAcademicYear, setCreateAcademicYear] = useState("");
  const [createTerm, setCreateTerm] = useState("");
  const [createStart, setCreateStart] = useState("");
  const [createEnd, setCreateEnd] = useState("");
  const [createDesc, setCreateDesc] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Load academic years and timelines
  useEffect(() => {
    setIsLoading(true);
    api.get<string[]>('/academics/timelines/academic-years')
      .then((res) => {
        const years: string[] = Array.isArray(res.data) ? res.data : [];
        setAcademicYears(years);
        if (years.length > 0) {
          setSelectedYear(years[0]);
          setCreateAcademicYear(years[0]);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedYear) return;
    api.get<AcademicTimeline[]>('/academics/timelines', { academicYear: selectedYear, term: selectedTerm || undefined })
      .then((res) => {
        const items = Array.isArray(res.data) ? res.data : [];
        setTimelines(items);
      })
      .catch(() => setTimelines([]));
  }, [selectedYear, selectedTerm]);

  // Derive unique terms for selected year
  const termsForYear = [...new Set(timelines.map((t) => t.term).filter(Boolean) as string[])].sort();

  // Group timelines into lanes by status
  const laneGroups: Record<LaneStatus, AcademicTimeline[]> = {
    open: timelines.filter((t) => t.status === 'DRAFT'),
    risk: [],
    locked: timelines.filter((t) => t.status === 'ACTIVE'),
    done: timelines.filter((t) => t.status === 'CLOSED' || t.status === 'CANCELLED'),
  };

  const statusCounts = {
    locked: laneGroups.locked.length,
    dueSoon: timelines.filter((t) => {
      const end = new Date(t.endDate);
      const diff = (end.getTime() - Date.now()) / 86400000;
      return diff >= 0 && diff <= 7;
    }).length,
    overdue: timelines.filter((t) => new Date(t.endDate) < new Date() && t.status === 'ACTIVE').length,
  };

  const allTimelines = timelines;
  const selectedWindow = allTimelines.find((c) => c.id === selectedWindowId) ?? null;
  const selectedWindowMilestones = selectedWindowId
    ? (milestonesByWindow[selectedWindowId] ?? [])
    : [];
  const uniqueMembers = [
    ...new Set(selectedWindowMilestones.map((m) => m.assignee)),
  ];

  const openDetail = (id: string) => {
    setSelectedWindowId(id);
    setShowAddForm(false);
    resetAddForm();
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setDetailVisible(true)),
    );
  };

  const closeDetail = () => {
    setDetailVisible(false);
    setTimeout(() => {
      setSelectedWindowId(null);
      setShowAddForm(false);
    }, 220);
  };

  const resetAddForm = () => {
    setNewMilestoneTitle("");
    setNewMilestoneDue("");
    setNewMilestoneAssignee("");
    setNewMilestoneNotes("");
  };

  const addMilestone = () => {
    if (!selectedWindowId || !newMilestoneTitle.trim()) return;
    const next: MilestoneItem = {
      id: `MS-${++milestoneCounter.current}`,
      title: newMilestoneTitle.trim(),
      due: newMilestoneDue || "TBD",
      assignee: newMilestoneAssignee,
      status: "Not Started",
      notes: newMilestoneNotes.trim(),
    };
    setMilestonesByWindow((prev) => ({
      ...prev,
      [selectedWindowId]: [...(prev[selectedWindowId] ?? []), next],
    }));
    resetAddForm();
    setShowAddForm(false);
  };

  const deleteMilestone = (milestoneId: string) => {
    if (!selectedWindowId) return;
    setMilestonesByWindow((prev) => ({
      ...prev,
      [selectedWindowId]: (prev[selectedWindowId] ?? []).filter(
        (m) => m.id !== milestoneId,
      ),
    }));
  };

  const detailOpen = selectedWindowId !== null;

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Academic Timeline"
        subtitle="Plan, lock, and monitor term timelines using a sprint-style board for academics operations."
        breadcrumbs={["Academics", "Timeline"]}
        actions={
          <>
            <button
              onClick={() => setIsRulesDialogOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold body-font text-zinc-600"
            >
              <Settings2 size={13} />
              Timeline Rules
            </button>
            <AcademicsActionButton icon={Plus} tone="dark" onClick={() => setShowCreateForm(true)}>
              Add Timeline Window
            </AcademicsActionButton>
          </>
        }
      />

      {/* ── Board view ── */}
      {!detailOpen ? (
        <>
          {/* Term stats bar */}
          <section className="rounded-2xl bg-[#F8FAFD] p-4 sm:p-5">
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedYear}
                  onChange={(e) => { setSelectedYear(e.target.value); setSelectedTerm(""); }}
                  disabled={isLoading}
                  className="rounded-full border border-zinc-200 bg-white px-3 py-1 body-font text-xs font-semibold text-[#1A1020] outline-none focus:border-[#427AB5] disabled:opacity-60"
                >
                  {academicYears.length === 0 && <option value="">No years found</option>}
                  {academicYears.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                {termsForYear.length > 0 && (
                  <select
                    value={selectedTerm}
                    onChange={(e) => setSelectedTerm(e.target.value)}
                    className="rounded-full border border-zinc-200 bg-white px-3 py-1 body-font text-xs font-semibold text-[#1A1020] outline-none focus:border-[#427AB5]"
                  >
                    <option value="">All terms</option>
                    {termsForYear.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                )}
                <span className="rounded-full bg-white px-3 py-1 body-font text-xs text-zinc-500">
                  {timelines.length} window{timelines.length !== 1 ? "s" : ""}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-zinc-200 px-2.5 py-1 body-font text-[11px] font-semibold text-zinc-700">
                  Active: {statusCounts.locked}
                </span>
                <span className="rounded-full bg-amber-100 px-2.5 py-1 body-font text-[11px] font-semibold text-amber-700">
                  Due soon: {statusCounts.dueSoon}
                </span>
                <span className="rounded-full bg-rose-100 px-2.5 py-1 body-font text-[11px] font-semibold text-rose-700">
                  Overdue: {statusCounts.overdue}
                </span>
              </div>
            </div>
          </section>

          {/* Sprint board */}
          <section className="rounded-2xl bg-white p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
              <div>
                <h2 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">
                  Term Timeline Board
                </h2>
                <p className="body-font mt-1 text-xs text-zinc-500">
                  Academic windows grouped by status.
                </p>
              </div>
              <AcademicsStatusBadge tone="neutral">
                {isLoading ? "Loading..." : `${timelines.length} windows`}
              </AcademicsStatusBadge>
            </div>

            {isLoading ? (
              <p className="py-8 text-center body-font text-sm text-zinc-400">Loading timelines…</p>
            ) : timelines.length === 0 ? (
              <div className="py-12 text-center">
                <p className="body-font text-sm text-zinc-400">No timeline windows for this year.</p>
                <button
                  onClick={() => setShowCreateForm(true)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white"
                >
                  <Plus size={13} /> Add first window
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto pb-1">
                <div className="grid min-w-240 grid-cols-3 gap-3">
                  {(
                    [
                      { id: "draft", title: "Draft", subtitle: "Planned windows", state: "open" as LaneStatus, items: laneGroups.open },
                      { id: "active", title: "Active", subtitle: "Open & enforceable", state: "locked" as LaneStatus, items: laneGroups.locked },
                      { id: "closed", title: "Closed / Cancelled", subtitle: "Completed windows", state: "done" as LaneStatus, items: laneGroups.done },
                    ] as const
                  ).map((lane) => (
                    <article key={lane.id} className="rounded-xl bg-[#F8FAFD] p-3">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div>
                          <h3 className="atlas-font text-sm font-black text-[#1A1020]">{lane.title}</h3>
                          <p className="body-font text-[11px] text-zinc-500">{lane.subtitle}</p>
                        </div>
                        <span className={`rounded-full px-2 py-1 body-font text-[10px] font-semibold ${laneTone(lane.state)}`}>
                          {lane.items.length}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {lane.items.length === 0 && (
                          <p className="py-4 text-center body-font text-[11px] text-zinc-400">No windows</p>
                        )}
                        {lane.items.map((window) => {
                          const start = new Date(window.startDate).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
                          const end = new Date(window.endDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
                          const tone: "success" | "primary" | "neutral" | "warning" | "danger" =
                            window.status === "ACTIVE" ? "success"
                            : window.status === "DRAFT" ? "primary"
                            : window.status === "CANCELLED" ? "danger"
                            : "neutral";
                          return (
                            <button
                              key={window.id}
                              onClick={() => openDetail(window.id)}
                              className="w-full rounded-lg bg-white p-2.5 text-left transition-colors hover:bg-[#EEF4FB]"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="body-font text-xs font-semibold text-[#1A1020]">{window.name}</p>
                                <AcademicsStatusBadge tone={tone}>{window.status}</AcademicsStatusBadge>
                              </div>
                              <p className="body-font mt-1 text-[11px] text-zinc-500">{window.type}</p>
                              <p className="body-font mt-0.5 text-[11px] text-zinc-500">{start} – {end}</p>
                              {window.term && (
                                <p className="body-font text-[11px] text-zinc-400">{window.term}</p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </section>
        </>
      ) : null}

      {/* ── Window detail page — full-width, replaces board ── */}
      {detailOpen && selectedWindow ? (
        <section
          className={`rounded-2xl bg-white p-5 sm:p-6 transition-all duration-200 ease-out ${
            detailVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
          }`}
        >
          {/* Page header */}
          <div className="mb-6 border-b border-zinc-200/80 pb-5">
            <div className="mb-3">
              <button onClick={closeDetail} className="body-font text-xs font-semibold text-zinc-400 transition-colors hover:text-[#1A1020]">
                ← Back to board
              </button>
            </div>

            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">
                  {selectedWindow.name}
                </h2>
                <p className="body-font mt-1 text-xs text-zinc-500">
                  {new Date(selectedWindow.startDate).toLocaleDateString()} – {new Date(selectedWindow.endDate).toLocaleDateString()}
                  {selectedWindow.term ? ` · ${selectedWindow.term}` : ""}
                  {selectedWindow.description ? ` · ${selectedWindow.description}` : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {selectedWindow.status === 'DRAFT' && (
                  <button
                    onClick={async () => {
                      await api.patch(`/academics/timelines/${selectedWindow.id}/activate`, {});
                      setTimelines((prev) => prev.map((t) => t.id === selectedWindow.id ? { ...t, status: 'ACTIVE' as const } : t));
                    }}
                    className="rounded-md bg-emerald-600 px-2.5 py-1.5 body-font text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Activate
                  </button>
                )}
                {selectedWindow.status === 'ACTIVE' && (
                  <button
                    onClick={async () => {
                      await api.patch(`/academics/timelines/${selectedWindow.id}/close`, {});
                      setTimelines((prev) => prev.map((t) => t.id === selectedWindow.id ? { ...t, status: 'CLOSED' as const } : t));
                    }}
                    className="rounded-md bg-zinc-700 px-2.5 py-1.5 body-font text-xs font-semibold text-white hover:bg-zinc-800"
                  >
                    Close
                  </button>
                )}
                <AcademicsStatusBadge tone={selectedWindow.status === 'ACTIVE' ? 'success' : selectedWindow.status === 'DRAFT' ? 'primary' : selectedWindow.status === 'CANCELLED' ? 'danger' : 'neutral'}>
                  {selectedWindow.status}
                </AcademicsStatusBadge>
                <button
                  onClick={closeDetail}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600"
                  aria-label="Close window detail"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          </div>

          {/* Two-column body: milestones + sidebar */}
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_272px]">
            {/* Left — Milestones */}
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="atlas-font text-sm font-black text-[#1A1020]">
                    Milestones
                  </h3>
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 body-font text-[11px] text-zinc-500">
                    {selectedWindowMilestones.length}
                  </span>
                </div>
                {!showAddForm && (
                  <button
                    onClick={() => setShowAddForm(true)}
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2.5 py-1.5 body-font text-xs text-zinc-600 transition-colors hover:bg-zinc-50"
                  >
                    <Plus size={11} />
                    New milestone
                  </button>
                )}
              </div>

              <div className="overflow-hidden rounded-xl border border-zinc-100">
                {selectedWindowMilestones.length === 0 && !showAddForm ? (
                  <p className="bg-white px-4 py-10 text-center body-font text-xs text-zinc-400">
                    No milestones yet for this window.
                  </p>
                ) : (
                  <div className="divide-y divide-zinc-100">
                    {selectedWindowMilestones.map((ms) => (
                      <div
                        key={ms.id}
                        className="group flex items-center gap-3 bg-white px-4 py-3 transition-colors hover:bg-zinc-50"
                      >
                        <MilestoneStatusDot status={ms.status} />
                        <div className="min-w-0 flex-1">
                          <p className="body-font truncate text-sm text-[#1A1020]">
                            {ms.title}
                          </p>
                          {ms.notes ? (
                            <p className="body-font mt-0.5 truncate text-[11px] text-zinc-400">
                              {ms.notes}
                            </p>
                          ) : null}
                        </div>
                        {ms.due !== "TBD" && (
                          <span className="shrink-0 rounded-md bg-zinc-100 px-2 py-0.5 body-font text-[11px] text-zinc-500">
                            {ms.due}
                          </span>
                        )}
                        <AssigneeChip name={ms.assignee} />
                        <button
                          onClick={() => deleteMilestone(ms.id)}
                          className="ml-0.5 shrink-0 text-zinc-300 opacity-0 transition-opacity hover:text-zinc-500 group-hover:opacity-100"
                          aria-label="Remove milestone"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {showAddForm ? (
                  <div className="space-y-2.5 border-t border-zinc-100 bg-white p-4">
                    <input
                      autoFocus
                      value={newMilestoneTitle}
                      onChange={(e) => setNewMilestoneTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") addMilestone();
                        if (e.key === "Escape") {
                          setShowAddForm(false);
                          resetAddForm();
                        }
                      }}
                      placeholder="Milestone title"
                      className="w-full body-font text-sm text-[#1A1020] outline-none placeholder:text-zinc-400"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        value={newMilestoneDue}
                        onChange={(e) => setNewMilestoneDue(e.target.value)}
                        placeholder="Due date (e.g. Jun 20, 2026)"
                        className="w-52 rounded-md border border-zinc-200 px-2.5 py-1.5 body-font text-xs text-zinc-600 outline-none focus:border-[#427AB5]"
                      />
                      <select
                        value={newMilestoneAssignee}
                        onChange={(e) => setNewMilestoneAssignee(e.target.value)}
                        placeholder="Assignee name"
                        className="rounded-md border border-zinc-200 px-2.5 py-1.5 body-font text-xs text-zinc-600 outline-none focus:border-[#427AB5]"
                      />
                    </div>
                    <textarea
                      value={newMilestoneNotes}
                      onChange={(e) => setNewMilestoneNotes(e.target.value)}
                      placeholder="Notes (optional)"
                      rows={2}
                      className="w-full resize-none rounded-md border border-zinc-200 px-2.5 py-1.5 body-font text-xs text-zinc-600 outline-none focus:border-[#427AB5]"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={addMilestone}
                        className="rounded-md bg-[#1A1020] px-3 py-1.5 body-font text-xs font-semibold text-white transition-colors hover:bg-[#2d1f3a]"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setShowAddForm(false);
                          resetAddForm();
                        }}
                        className="rounded-md border border-zinc-200 px-3 py-1.5 body-font text-xs text-zinc-600 transition-colors hover:bg-zinc-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowAddForm(true)}
                    className="flex w-full items-center gap-2 border-t border-zinc-100 bg-white px-4 py-3 body-font text-xs text-zinc-400 transition-colors hover:bg-zinc-50 hover:text-zinc-600"
                  >
                    <Plus size={12} />
                    Add a milestone...
                  </button>
                )}
              </div>
            </div>

            {/* Right — Properties sidebar */}
            <div className="space-y-4">
              <div className="rounded-xl border border-zinc-100 bg-[#F8FAFD] p-4">
                <p className="atlas-font mb-3 text-[10px] font-black uppercase tracking-wider text-zinc-400">
                  Details
                </p>
                <div className="space-y-3 body-font text-xs">
                  <div>
                    <p className="text-zinc-400">Type</p>
                    <p className="mt-0.5 font-medium text-[#1A1020]">{selectedWindow.type}</p>
                  </div>
                  <div>
                    <p className="text-zinc-400">Academic Year</p>
                    <p className="mt-0.5 font-medium text-[#1A1020]">{selectedWindow.academicYear}</p>
                  </div>
                  <div>
                    <p className="text-zinc-400">Term</p>
                    <p className="mt-0.5 font-medium text-[#1A1020]">{selectedWindow.term || "—"}</p>
                  </div>
                  <div>
                    <p className="text-zinc-400">Window</p>
                    <p className="mt-0.5 font-medium text-[#1A1020]">
                      {new Date(selectedWindow.startDate).toLocaleDateString()} – {new Date(selectedWindow.endDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-400">Status</p>
                    <div className="mt-1">
                      <AcademicsStatusBadge tone={selectedWindow.status === 'ACTIVE' ? 'success' : selectedWindow.status === 'DRAFT' ? 'primary' : 'neutral'}>
                        {selectedWindow.status}
                      </AcademicsStatusBadge>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Create timeline window dialog */}
      {showCreateForm && (
        <div className="fixed inset-0 z-50 bg-[#1A1020]/45 p-4 sm:p-6" onClick={() => setShowCreateForm(false)}>
          <div className="mx-auto max-w-xl rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-start justify-between gap-3 border-b border-zinc-200/80 pb-3">
              <h3 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">New Timeline Window</h3>
              <button onClick={() => setShowCreateForm(false)} className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 text-zinc-400 hover:bg-zinc-50"><X size={13} /></button>
            </div>
            {saveError && <p className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 body-font text-xs text-rose-700">{saveError}</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="body-font text-xs text-zinc-500">Name</label>
                <input value={createName} onChange={(e) => setCreateName(e.target.value)} placeholder="e.g. Term 1 Grade Submission" className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">Type</label>
                <select value={createType} onChange={(e) => setCreateType(e.target.value)} className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]">
                  {["GRADE_SUBMISSION","EXAM_SCHEDULING","TIMETABLE_EDITING","REPORT_PUBLISHING","ENROLLMENT","GENERAL"].map((t) => (
                    <option key={t} value={t}>{t.replace(/_/g," ")}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">Academic Year</label>
                <input value={createAcademicYear} onChange={(e) => setCreateAcademicYear(e.target.value)} placeholder="e.g. 2025-2026" className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">Term (optional)</label>
                <input value={createTerm} onChange={(e) => setCreateTerm(e.target.value)} placeholder="e.g. T1" className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">Start Date</label>
                <input type="date" value={createStart} onChange={(e) => setCreateStart(e.target.value)} className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">End Date</label>
                <input type="date" value={createEnd} onChange={(e) => setCreateEnd(e.target.value)} className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
              </div>
              <div className="sm:col-span-2">
                <label className="body-font text-xs text-zinc-500">Description (optional)</label>
                <textarea value={createDesc} onChange={(e) => setCreateDesc(e.target.value)} rows={2} className="mt-1 w-full rounded-md border border-zinc-200 px-2.5 py-2 body-font text-sm resize-none outline-none focus:border-[#406AAF]" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <button
                disabled={isSaving}
                onClick={async () => {
                  if (!createName.trim() || !createAcademicYear || !createStart || !createEnd) {
                    setSaveError("Name, academic year, start and end dates are required.");
                    return;
                  }
                  setSaveError(""); setIsSaving(true);
                  try {
                    const res = await api.post<AcademicTimeline>('/academics/timelines', {
                      name: createName.trim(),
                      type: createType,
                      academicYear: createAcademicYear,
                      term: createTerm || undefined,
                      startDate: new Date(createStart).toISOString(),
                      endDate: new Date(createEnd).toISOString(),
                      description: createDesc || undefined,
                    });
                    setTimelines((prev) => [...prev, res.data]);
                    if (!academicYears.includes(createAcademicYear)) {
                      setAcademicYears((prev) => [...prev, createAcademicYear]);
                    }
                    setShowCreateForm(false);
                    setCreateName(""); setCreateTerm(""); setCreateStart(""); setCreateEnd(""); setCreateDesc("");
                  } catch (err) {
                    setSaveError(err instanceof Error ? err.message : "Failed to create window.");
                  } finally {
                    setIsSaving(false);
                  }
                }}
                className="rounded-md bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60"
              >
                {isSaving ? "Creating…" : "Create Window"}
              </button>
              <button onClick={() => setShowCreateForm(false)} className="rounded-md border border-zinc-200 px-3 py-2 body-font text-xs text-zinc-600 hover:bg-zinc-50">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Timeline Rules dialog */}
      {isRulesDialogOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#1A1020]/45 p-4 sm:p-6"
          onClick={() => setIsRulesDialogOpen(false)}
        >
          <div
            className="mx-auto max-w-3xl rounded-2xl bg-white p-4 sm:p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3 border-b border-zinc-200/80 pb-3">
              <div>
                <h3 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">
                  Timeline Rules & Lock Controls
                </h3>
                <p className="mt-1 body-font text-xs text-zinc-500">
                  Manage calendar locks and rule policies for term timeline
                  governance.
                </p>
              </div>
              <button
                onClick={() => setIsRulesDialogOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-50"
                aria-label="Close timeline rules dialog"
              >
                <X size={14} />
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <section className="rounded-xl bg-[#F8FAFD] p-3.5">
                <h4 className="atlas-font text-sm font-black text-[#1A1020]">
                  Lock Controls
                </h4>
                <div className="mt-3 space-y-2 body-font text-xs text-zinc-600">
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                    <span>Planning edits</span>
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <Unlock size={12} /> Open
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                    <span>Milestone dates</span>
                    <span className="inline-flex items-center gap-1 text-zinc-700">
                      <Lock size={12} /> Locked
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                    <span>Published windows</span>
                    <span className="inline-flex items-center gap-1 text-zinc-700">
                      <Lock size={12} /> Locked
                    </span>
                  </div>
                </div>
              </section>

              <section className="rounded-xl bg-[#F8FAFD] p-3.5">
                <h4 className="atlas-font text-sm font-black text-[#1A1020]">
                  Timeline Rules
                </h4>
                <div className="mt-3 space-y-2 body-font text-xs text-zinc-600">
                  <div className="rounded-lg bg-white px-3 py-2">
                    Freeze timeline 10 days before report release.
                  </div>
                  <div className="rounded-lg bg-white px-3 py-2">
                    Require HoD approval for CAT or moderation date shifts.
                  </div>
                  <div className="rounded-lg bg-white px-3 py-2">
                    Auto-flag windows with no owner after publish.
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
