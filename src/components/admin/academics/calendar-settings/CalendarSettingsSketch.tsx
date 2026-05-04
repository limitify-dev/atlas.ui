"use client";

import { useRef, useState } from "react";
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

type TermKey = "term1_2026" | "term2_2026" | "term3_2026";
type LaneStatus = "open" | "risk" | "locked" | "done";

type TimelineCard = {
  id: string;
  title: string;
  window: string;
  owner: string;
  scope: string;
  statusLabel: string;
  statusTone: "primary" | "warning" | "danger" | "success" | "neutral";
};

type SprintLane = {
  id: string;
  title: string;
  subtitle: string;
  state: LaneStatus;
  cards: TimelineCard[];
};

type MilestoneItem = {
  id: string;
  title: string;
  due: string;
  assignee: string;
  status: "Not Started" | "On Track" | "At Risk" | "Overdue" | "Done";
  notes: string;
};

const termOptions: { value: TermKey; label: string }[] = [
  { value: "term1_2026", label: "Term 1, 2026" },
  { value: "term2_2026", label: "Term 2, 2026" },
  { value: "term3_2026", label: "Term 3, 2026" },
];

const termMeta: Record<
  TermKey,
  {
    rebVersion: string;
    weekRange: string;
    windowsLocked: number;
    dueSoon: number;
    overdue: number;
  }
> = {
  term1_2026: {
    rebVersion: "REB CBC v2025.1",
    weekRange: "Week 1 - Week 12",
    windowsLocked: 6,
    dueSoon: 5,
    overdue: 1,
  },
  term2_2026: {
    rebVersion: "REB CBC v2025.2",
    weekRange: "Week 1 - Week 12",
    windowsLocked: 8,
    dueSoon: 9,
    overdue: 4,
  },
  term3_2026: {
    rebVersion: "REB CBC v2025.2",
    weekRange: "Week 1 - Week 12",
    windowsLocked: 7,
    dueSoon: 6,
    overdue: 2,
  },
};

const sprintLanes: SprintLane[] = [
  {
    id: "planned",
    title: "Planned",
    subtitle: "Configured windows",
    state: "open",
    cards: [
      {
        id: "TL-001",
        title: "Term opens + Scheme sign-off",
        window: "May 06 - May 08",
        owner: "Academics Office",
        scope: "S1-S6",
        statusLabel: "Ready",
        statusTone: "primary",
      },
      {
        id: "TL-002",
        title: "CAT Blueprint Setup",
        window: "May 13 - May 15",
        owner: "Exam Office",
        scope: "S1-S6",
        statusLabel: "Configured",
        statusTone: "neutral",
      },
    ],
  },
  {
    id: "active",
    title: "Active Window",
    subtitle: "Current execution",
    state: "risk",
    cards: [
      {
        id: "TL-014",
        title: "Formative Checkpoint 60%",
        window: "Jun 11 - Jun 18",
        owner: "HoDs",
        scope: "S1-S5",
        statusLabel: "Due Soon",
        statusTone: "warning",
      },
      {
        id: "TL-017",
        title: "CAT Moderation Pack",
        window: "Jun 17 - Jun 20",
        owner: "Science HoD",
        scope: "S3-S6",
        statusLabel: "At Risk",
        statusTone: "danger",
      },
    ],
  },
  {
    id: "review",
    title: "Review & Approvals",
    subtitle: "Pending sign-off",
    state: "locked",
    cards: [
      {
        id: "TL-021",
        title: "Mid-term grade validation",
        window: "Jun 20 - Jun 24",
        owner: "Academic Committee",
        scope: "S1-S6",
        statusLabel: "Locked",
        statusTone: "neutral",
      },
      {
        id: "TL-022",
        title: "Parent report publishing prep",
        window: "Jun 24 - Jun 26",
        owner: "Academic Office",
        scope: "All classes",
        statusLabel: "Awaiting unlock",
        statusTone: "neutral",
      },
    ],
  },
  {
    id: "published",
    title: "Published",
    subtitle: "Locked baseline windows",
    state: "done",
    cards: [
      {
        id: "TL-030",
        title: "Term key dates baseline",
        window: "Locked on May 02",
        owner: "Admin",
        scope: "S1-S6",
        statusLabel: "Published",
        statusTone: "success",
      },
    ],
  },
];

function laneTone(state: LaneStatus) {
  if (state === "open") return "bg-[#EEF4FB] text-[#406AAF]";
  if (state === "risk") return "bg-amber-100 text-amber-700";
  if (state === "locked") return "bg-zinc-200 text-zinc-700";
  return "bg-emerald-100 text-emerald-700";
}

const weekGridRows = [
  {
    item: "Term Opening & Onboarding",
    owner: "Academics Office",
    weeks: ["active", "active", "", "", "", "", "", "", "", "", "", ""],
  },
  {
    item: "CAT Preparation Window",
    owner: "Exam Office",
    weeks: ["", "", "active", "active", "", "", "", "", "", "", "", ""],
  },
  {
    item: "Moderation & Review",
    owner: "HoDs",
    weeks: ["", "", "", "", "", "active", "active", "", "", "", "", ""],
  },
  {
    item: "Progress Report Release",
    owner: "Academic Office",
    weeks: ["", "", "", "", "", "", "", "", "active", "active", "", ""],
  },
];

const assigneeOptions = [
  "Maths HoD",
  "Science HoD",
  "Languages HoD",
  "Exam Office",
  "Academic Office",
  "Admin",
];

const initialMilestonesByWindow: Record<string, MilestoneItem[]> = {
  "TL-001": [
    {
      id: "MS-001",
      title: "Scheme of work signed",
      due: "May 07, 2026",
      assignee: "Maths HoD",
      status: "Done",
      notes: "Submitted and validated.",
    },
    {
      id: "MS-002",
      title: "Class onboarding checklist complete",
      due: "May 08, 2026",
      assignee: "Academic Office",
      status: "On Track",
      notes: "Missing 2 sections in S3.",
    },
  ],
  "TL-017": [
    {
      id: "MS-021",
      title: "Moderation rubric final draft",
      due: "Jun 18, 2026",
      assignee: "Science HoD",
      status: "At Risk",
      notes: "Waiting for two department submissions.",
    },
    {
      id: "MS-022",
      title: "CAT moderation panel assigned",
      due: "Jun 19, 2026",
      assignee: "Exam Office",
      status: "Not Started",
      notes: "",
    },
  ],
};

function MilestoneStatusDot({ status }: { status: MilestoneItem["status"] }) {
  if (status === "Done")
    return <CheckCircle2 size={15} className="shrink-0 text-emerald-500" />;
  if (status === "On Track")
    return (
      <div className="h-3.75 w-3.75 shrink-0 rounded-full border-[2.5px] border-[#427AB5] bg-[#EEF4FB]" />
    );
  if (status === "At Risk")
    return (
      <div className="h-3.75 w-3.75 shrink-0 rounded-full border-[2.5px] border-amber-400 bg-amber-50" />
    );
  if (status === "Overdue")
    return (
      <div className="h-3.75 w-3.75 shrink-0 rounded-full border-[2.5px] border-rose-500 bg-rose-50" />
    );
  return (
    <div className="h-3.75 w-3.75 shrink-0 rounded-full border-2 border-zinc-300 bg-white" />
  );
}

function AssigneeChip({ name }: { name: string }) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-zinc-100 px-1.5 py-0.5 body-font text-[11px] text-zinc-600">
      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#406AAF] text-[8px] font-bold text-white">
        {initials}
      </span>
      {name}
    </span>
  );
}

export default function CalendarSettingsSketch() {
  const milestoneCounter = useRef(200);
  const [selectedTerm, setSelectedTerm] = useState<TermKey>("term2_2026");
  const [isRulesDialogOpen, setIsRulesDialogOpen] = useState(false);
  const [selectedWindowId, setSelectedWindowId] = useState<string | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [milestonesByWindow, setMilestonesByWindow] = useState<
    Record<string, MilestoneItem[]>
  >(initialMilestonesByWindow);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState("");
  const [newMilestoneDue, setNewMilestoneDue] = useState("");
  const [newMilestoneAssignee, setNewMilestoneAssignee] = useState(
    assigneeOptions[0],
  );
  const [newMilestoneNotes, setNewMilestoneNotes] = useState("");

  const term = termMeta[selectedTerm];
  const allWindowCards = sprintLanes.flatMap((l) => l.cards);
  const selectedWindow =
    allWindowCards.find((c) => c.id === selectedWindowId) ?? null;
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
    setNewMilestoneAssignee(assigneeOptions[0]);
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
            <AcademicsActionButton icon={Plus} tone="dark">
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
                <label className="sr-only" htmlFor="calendar-term-select">
                  Select term
                </label>
                <select
                  id="calendar-term-select"
                  value={selectedTerm}
                  onChange={(e) => setSelectedTerm(e.target.value as TermKey)}
                  className="rounded-full border border-zinc-200 bg-white px-3 py-1 body-font text-xs font-semibold text-[#1A1020] outline-none focus:border-[#427AB5]"
                >
                  {termOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <span className="rounded-full bg-white px-3 py-1 body-font text-xs text-zinc-600">
                  {term.rebVersion}
                </span>
                <span className="rounded-full bg-white px-3 py-1 body-font text-xs text-zinc-500">
                  {term.weekRange}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-zinc-200 px-2.5 py-1 body-font text-[11px] font-semibold text-zinc-700">
                  Locked windows: {term.windowsLocked}
                </span>
                <span className="rounded-full bg-amber-100 px-2.5 py-1 body-font text-[11px] font-semibold text-amber-700">
                  Due soon: {term.dueSoon}
                </span>
                <span className="rounded-full bg-rose-100 px-2.5 py-1 body-font text-[11px] font-semibold text-rose-700">
                  Overdue: {term.overdue}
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
                  Drag-style lane organization inspired by sprint boards.
                </p>
              </div>
              <AcademicsStatusBadge tone="neutral">
                Baseline lock enabled
              </AcademicsStatusBadge>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="grid min-w-240 grid-cols-4 gap-3">
                {sprintLanes.map((lane) => (
                  <article
                    key={lane.id}
                    className="rounded-xl bg-[#F8FAFD] p-3"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div>
                        <h3 className="atlas-font text-sm font-black text-[#1A1020]">
                          {lane.title}
                        </h3>
                        <p className="body-font text-[11px] text-zinc-500">
                          {lane.subtitle}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-1 body-font text-[10px] font-semibold ${laneTone(lane.state)}`}
                      >
                        {lane.state === "open"
                          ? "Open"
                          : lane.state === "risk"
                            ? "Attention"
                            : lane.state === "locked"
                              ? "Locked"
                              : "Done"}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {lane.cards.map((card) => (
                        <button
                          key={card.id}
                          onClick={() => openDetail(card.id)}
                          className="w-full rounded-lg bg-white p-2.5 text-left transition-colors hover:bg-[#EEF4FB]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="body-font text-xs font-semibold text-[#1A1020]">
                              {card.title}
                            </p>
                            <AcademicsStatusBadge tone={card.statusTone}>
                              {card.statusLabel}
                            </AcademicsStatusBadge>
                          </div>
                          <p className="body-font mt-1 text-[11px] text-zinc-500">
                            {card.id}
                          </p>
                          <p className="body-font mt-1 text-[11px] text-zinc-500">
                            {card.window}
                          </p>
                          <p className="body-font text-[11px] text-zinc-500">
                            {card.owner} · {card.scope}
                          </p>
                        </button>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        </>
      ) : null}

      {/* ── Window detail page — full-width, replaces board ── */}
      {detailOpen && selectedWindow ? (
        <section
          className={`rounded-2xl bg-white p-5 sm:p-6 transition-all duration-200 ease-out ${
            detailVisible
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-3"
          }`}
        >
          {/* Page header */}
          <div className="mb-6 border-b border-zinc-200/80 pb-5">
            <div className="mb-3">
              <button
                onClick={closeDetail}
                className="body-font text-xs font-semibold text-zinc-400 transition-colors hover:text-[#1A1020]"
              >
                {selectedWindow.id}
              </button>
            </div>

            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">
                  {selectedWindow.title}
                </h2>
                <p className="body-font mt-1 text-xs text-zinc-500">
                  {selectedWindow.window} &middot; {selectedWindow.owner}{" "}
                  &middot; {selectedWindow.scope}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <AcademicsStatusBadge tone={selectedWindow.statusTone}>
                  {selectedWindow.statusLabel}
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
                        onChange={(e) =>
                          setNewMilestoneAssignee(e.target.value)
                        }
                        className="rounded-md border border-zinc-200 px-2.5 py-1.5 body-font text-xs text-zinc-600 outline-none focus:border-[#427AB5]"
                      >
                        {assigneeOptions.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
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
                    <p className="text-zinc-400">Owner</p>
                    <p className="mt-0.5 font-medium text-[#1A1020]">
                      {selectedWindow.owner}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-400">Scope</p>
                    <p className="mt-0.5 font-medium text-[#1A1020]">
                      {selectedWindow.scope}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-400">Window</p>
                    <p className="mt-0.5 font-medium text-[#1A1020]">
                      {selectedWindow.window}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-400">Status</p>
                    <div className="mt-1">
                      <AcademicsStatusBadge tone={selectedWindow.statusTone}>
                        {selectedWindow.statusLabel}
                      </AcademicsStatusBadge>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-zinc-100 bg-[#F8FAFD] p-4">
                <p className="atlas-font mb-3 text-[10px] font-black uppercase tracking-wider text-zinc-400">
                  Members
                </p>
                {uniqueMembers.length > 0 ? (
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {uniqueMembers.map((member) => (
                      <AssigneeChip key={member} name={member} />
                    ))}
                  </div>
                ) : (
                  <p className="mb-3 body-font text-xs text-zinc-400">
                    No members assigned yet.
                  </p>
                )}
                <button className="inline-flex items-center gap-1.5 body-font text-xs text-zinc-400 transition-colors hover:text-zinc-600">
                  <Plus size={12} />
                  Assign member
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Calendar grid — board view only */}
      {!detailOpen ? (
        <section className="rounded-2xl bg-white p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
            <div>
              <h2 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">
                Locked Calendar Grid
              </h2>
              <p className="body-font mt-1 text-xs text-zinc-500">
                Week-by-week term windows with lock-safe baseline timeline.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <AcademicsStatusBadge tone="primary">
                Sprint View
              </AcademicsStatusBadge>
              <AcademicsStatusBadge tone="neutral">
                12-week timeline
              </AcademicsStatusBadge>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-240 body-font text-xs">
              <thead>
                <tr className="text-left text-zinc-400">
                  <th className="px-3 py-2 font-medium">Timeline Item</th>
                  <th className="px-3 py-2 font-medium">Owner</th>
                  {Array.from({ length: 12 }, (_, i) => (
                    <th key={i} className="px-2 py-2 text-center font-medium">
                      W{i + 1}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weekGridRows.map((row) => (
                  <tr
                    key={row.item}
                    className="border-t border-zinc-200/80 text-[#1A1020]"
                  >
                    <td className="px-3 py-2.5 font-medium">{row.item}</td>
                    <td className="px-3 py-2.5 text-zinc-500">{row.owner}</td>
                    {row.weeks.map((state, idx) => (
                      <td key={idx} className="px-1.5 py-2">
                        <div
                          className={`h-6 rounded-md ${
                            state === "active" ? "bg-[#406AAF]" : "bg-zinc-100"
                          }`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            <div className="rounded-lg bg-zinc-50 px-3 py-2 body-font text-xs text-zinc-600">
              <div className="inline-flex items-center gap-1.5">
                <CalendarDays size={13} className="text-[#406AAF]" />
                Baseline windows
              </div>
            </div>
            <div className="rounded-lg bg-zinc-50 px-3 py-2 body-font text-xs text-zinc-600">
              <div className="inline-flex items-center gap-1.5">
                <Lock size={13} className="text-zinc-700" />
                Lock enforced
              </div>
            </div>
            <div className="rounded-lg bg-zinc-50 px-3 py-2 body-font text-xs text-zinc-600">
              <div className="inline-flex items-center gap-1.5">
                <AlertTriangle size={13} className="text-amber-600" />
                Risk signal active
              </div>
            </div>
            <div className="rounded-lg bg-zinc-50 px-3 py-2 body-font text-xs text-zinc-600">
              <div className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-emerald-700" />
                Publish-ready windows
              </div>
            </div>
          </div>
        </section>
      ) : null}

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
