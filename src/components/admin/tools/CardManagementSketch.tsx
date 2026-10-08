"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Download,
  Eye,
  IdCard,
  ImageOff,
  Loader2,
  PlayCircle,
  Plus,
  Radio,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  UserRound,
  Users,
  X,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import GradeLevelPills from "@/components/admin/academics/shared/GradeLevelPills";
import BulkUploadModal from "@/components/admin/common/BulkUploadModal";
import SketchCard from "@/components/admin/common/SketchCard";
import { TableSkeleton } from "@/components/ui/Skeletons";
import { getGrades, getSections, type Grade, type Section } from "@/lib/classrooms";
import { getStudents, type Student } from "@/lib/students";
import { getTeachers } from "@/lib/teachers";
import PhotoCaptureModal from "@/components/admin/tools/PhotoCaptureModal";
import CardPreviewModal from "@/components/admin/tools/CardPreviewModal";
import { exportClassCards } from "@/lib/cardExport";
import {
  bulkActivateCards,
  CARD_STATUS_META,
  cardOwnerName,
  createCard,
  deleteCard,
  getCards,
  getCardStatistics,
  updateCard,
  type Card,
  type CardStatistics,
  type CardStatus,
  type CardType,
} from "@/lib/cards";

const CARD_TYPES: CardType[] = ["STUDENT", "TEACHER", "STAFF", "VISITOR"];
const STATUS_OPTIONS: CardStatus[] = [
  "ACTIVE",
  "INACTIVE",
  "RESTRICTED",
  "BANNED",
  "LOST",
  "DAMAGED",
];

const TYPE_TONE: Record<CardType, string> = {
  STUDENT: "bg-[#EEF4FB] text-[#406AAF]",
  TEACHER: "bg-violet-50 text-violet-700",
  STAFF: "bg-amber-50 text-amber-700",
  VISITOR: "bg-zinc-100 text-zinc-500",
};

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function titleCase(s: string) {
  return s.charAt(0) + s.slice(1).toLowerCase();
}

/* ─── Pill selector (matches the Check-in Board) ─────────────────────────── */

function SelectorRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="body-font w-16 shrink-0 whitespace-nowrap pt-2.5 text-right text-xs text-zinc-400">
        {label}
      </span>
      <ChevronRight size={13} className="mt-2.5 shrink-0 text-zinc-300" />
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Pill({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center rounded-xl border px-3 py-1.5 body-font text-xs font-semibold transition-colors focus:outline-none ${
        active
          ? "border-[#427AB5] bg-[#427AB5] text-white"
          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"
      }`}
    >
      {label}
    </button>
  );
}

type Person = {
  id: string;
  name: string;
  kind: "student" | "teacher";
  subtitle: string;
};

/* ─── RFID scan-to-assign modal ─────────────────────────────────────────────
   A USB RFID reader behaves as a keyboard: it "types" the card UID then Enter.
   We keep a focused input; on Enter (or the Link button) we resolve the UID to
   an existing card or register a new one, then link it to the person.        */

function ScanAssignModal({
  person,
  existingCards,
  onClose,
  onDone,
  tenantId,
}: {
  person: Person;
  existingCards: Card[];
  onClose: () => void;
  onDone: () => void;
  tenantId?: string;
}) {
  const [value, setValue] = useState("");
  const [phase, setPhase] = useState<"idle" | "working" | "done" | "error">(
    "idle",
  );
  const [msg, setMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const focus = useCallback(() => inputRef.current?.focus(), []);
  useEffect(() => {
    focus();
  }, [focus]);

  const wantType: CardType = person.kind === "student" ? "STUDENT" : "TEACHER";
  const ownerKey = person.kind === "student" ? "studentId" : "teacherId";

  async function submit() {
    const uid = value.trim();
    if (!uid || phase === "working") return;
    setPhase("working");
    setMsg(null);
    try {
      const card =
        existingCards.find(
          (c) => c.cardNumber.toLowerCase() === uid.toLowerCase(),
        ) ??
        (await getCards({ search: uid }, tenantId)).find(
          (c) => c.cardNumber.toLowerCase() === uid.toLowerCase(),
        );

      if (card) {
        if (card[ownerKey] === person.id) {
          setPhase("done");
          setMsg(`${card.cardNumber} is already assigned to ${person.name}.`);
        } else if (card.studentId || card.teacherId) {
          setPhase("error");
          setMsg(
            `Card ${card.cardNumber} is already assigned to ${
              cardOwnerName(card) ?? "someone else"
            }. Unassign it first.`,
          );
          return;
        } else if (card.cardType !== wantType) {
          setPhase("error");
          setMsg(
            `Card ${card.cardNumber} is a ${titleCase(
              card.cardType,
            )} card — it can't be assigned to a ${person.kind}.`,
          );
          return;
        } else {
          await updateCard(card.id, { [ownerKey]: person.id }, tenantId);
          setPhase("done");
          setMsg(`Card ${card.cardNumber} linked to ${person.name}.`);
        }
      } else {
        const created = await createCard(
          { cardNumber: uid, cardType: wantType },
          tenantId,
        );
        await updateCard(created.id, { [ownerKey]: person.id }, tenantId);
        setPhase("done");
        setMsg(`New card ${uid} registered and linked to ${person.name}.`);
      }
      onDone();
      setTimeout(onClose, 1200);
    } catch (e) {
      setPhase("error");
      setMsg(e instanceof Error ? e.message : "Could not assign the card.");
    }
  }

  function reset() {
    setValue("");
    setPhase("idle");
    setMsg(null);
    setTimeout(focus, 0);
  }

  const scanning = phase === "idle" || phase === "working";

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/25 p-4 pt-24"
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3.5">
          <div>
            <h2 className="atlas-font text-sm font-black text-[#1A1020]">
              Assign a card
            </h2>
            <p className="body-font text-xs text-zinc-400">
              {person.name} · {person.subtitle}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-700"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5" onClick={focus}>
          <div
            className={`flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-colors ${
              phase === "done"
                ? "border-emerald-300 bg-emerald-50/60"
                : phase === "error"
                  ? "border-rose-300 bg-rose-50/60"
                  : "border-[#427AB5]/40 bg-[#427AB5]/5"
            }`}
          >
            <span
              className={`flex h-12 w-12 items-center justify-center rounded-full ${
                phase === "done"
                  ? "bg-emerald-100 text-emerald-600"
                  : phase === "error"
                    ? "bg-rose-100 text-rose-600"
                    : "bg-[#427AB5]/10 text-[#427AB5]"
              }`}
            >
              {phase === "working" ? (
                <Loader2 size={22} className="animate-spin" />
              ) : phase === "done" ? (
                <CheckCircle2 size={22} />
              ) : phase === "error" ? (
                <X size={22} />
              ) : (
                <Radio size={22} className="animate-pulse" />
              )}
            </span>

            <p className="atlas-font text-sm font-black text-[#1A1020]">
              {phase === "done"
                ? "Assigned"
                : phase === "error"
                  ? "Couldn't assign"
                  : phase === "working"
                    ? "Linking…"
                    : "Tap the card on the reader"}
            </p>
            <p className="body-font -mt-1 text-xs text-zinc-500">
              {msg ??
                "Hold the card to the USB reader, or type the number and press Enter."}
            </p>

            {scanning && (
              <input
                ref={inputRef}
                value={value}
                autoFocus
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    submit();
                  }
                }}
                placeholder="Card UID"
                className="mt-1 w-52 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-center font-mono text-sm tracking-widest outline-none focus:border-[#427AB5]"
              />
            )}
          </div>

          <div className="mt-4 flex justify-end gap-2">
            {phase === "error" ? (
              <button
                onClick={reset}
                className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
              >
                Try again
              </button>
            ) : (
              <button
                onClick={onClose}
                className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs text-zinc-500 hover:bg-zinc-50"
              >
                {phase === "done" ? "Close" : "Cancel"}
              </button>
            )}
            {scanning && (
              <button
                onClick={submit}
                disabled={!value.trim() || phase === "working"}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#427AB5] px-3 py-1.5 body-font text-xs font-semibold text-white disabled:opacity-50"
              >
                {phase === "working" && (
                  <Loader2 size={12} className="animate-spin" />
                )}
                Link card
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Assign tab: people-first roster with class / name filters ───────────── */

function AssignBoard({
  cards,
  onChanged,
  tenantId,
}: {
  cards: Card[];
  onChanged: () => void;
  tenantId?: string;
}) {
  const [kind, setKind] = useState<"student" | "teacher">("student");
  const [search, setSearch] = useState("");
  const [gradeId, setGradeId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [onlyUnassigned, setOnlyUnassigned] = useState(true);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanFor, setScanFor] = useState<Person | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const defaultedRef = useRef(false);

  useEffect(() => {
    getGrades(undefined, undefined, tenantId)
      .then((r) =>
        setGrades(
          ((r.items ?? r.data ?? []) as Grade[])
            .slice()
            .sort((a, b) => a.level - b.level),
        ),
      )
      .catch(() => {});
    getSections(undefined, undefined, tenantId)
      .then((r) =>
        setSections(
          ((r.items ?? r.data ?? []) as Section[])
            .slice()
            .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
        ),
      )
      .catch(() => {});
  }, [tenantId]);

  // No "all grades" view — land on the lowest grade once the list is in.
  useEffect(() => {
    if (defaultedRef.current || kind !== "student" || grades.length === 0) return;
    defaultedRef.current = true;
    setGradeId(grades[0].id);
  }, [grades, kind]);

  const filteredSections = useMemo(
    () => (gradeId ? sections.filter((s) => s.gradeId === gradeId) : sections),
    [sections, gradeId],
  );

  // A class is always selected — snap to the first section of the current grade
  // whenever the selection falls outside it.
  useEffect(() => {
    if (kind !== "student" || filteredSections.length === 0) return;
    if (!filteredSections.some((s) => s.id === sectionId)) {
      setSectionId(filteredSections[0].id);
    }
  }, [filteredSections, sectionId, kind]);

  const loadPeople = useCallback(() => {
    setLoading(true);
    const run =
      kind === "student"
        ? getStudents(
            {
              search: search || undefined,
              gradeId: gradeId || undefined,
              sectionId: sectionId || undefined,
              limit: 200,
            },
            undefined,
            tenantId,
          ).then((r) =>
            (r.items ?? []).map<Person>((s) => ({
              id: s.id,
              name: `${s.firstName} ${s.lastName}`.trim(),
              kind: "student",
              subtitle: [
                s.studentId,
                [s.gradeName, s.sectionName].filter(Boolean).join(" "),
              ]
                .filter(Boolean)
                .join(" · "),
            })),
          )
        : getTeachers({ search: search || undefined, limit: 200 }, undefined, tenantId).then(
            (r) =>
              (r.items ?? []).map<Person>((t) => ({
                id: t.id,
                name: `${t.firstName} ${t.lastName}`.trim(),
                kind: "teacher",
                subtitle: t.teacherId || t.email || "Teacher",
              })),
          );
    run
      .then(setPeople)
      .catch(() => setPeople([]))
      .finally(() => setLoading(false));
  }, [kind, search, gradeId, sectionId, tenantId]);

  useEffect(() => {
    const t = setTimeout(loadPeople, 250);
    return () => clearTimeout(t);
  }, [loadPeople]);

  const cardFor = useMemo(() => {
    const m = new Map<string, Card>();
    for (const c of cards) {
      if (c.studentId) m.set(c.studentId, c);
      if (c.teacherId) m.set(c.teacherId, c);
    }
    return m;
  }, [cards]);

  async function unassign(card: Card) {
    setBusyId(card.id);
    try {
      await updateCard(card.id, { studentId: null, teacherId: null }, tenantId);
      onChanged();
    } finally {
      setBusyId(null);
    }
  }

  const shown = onlyUnassigned
    ? people.filter((p) => !cardFor.get(p.id))
    : people;

  const selectCls =
    "rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-zinc-700 outline-none focus:border-[#427AB5]";

  return (
    <SketchCard className="bg-white border border-zinc-200/70">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="inline-flex rounded-xl border border-zinc-200 p-0.5">
          {(["student", "teacher"] as const).map((k) => (
            <button
              key={k}
              onClick={() => {
                setKind(k);
                setGradeId("");
                setSectionId("");
              }}
              className={`rounded-lg px-3 py-1.5 body-font text-xs font-semibold transition-colors ${
                kind === k
                  ? "bg-[#427AB5] text-white"
                  : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              {k === "student" ? "Students" : "Teachers"}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or ID…"
            className={`${selectCls} w-56 pl-8`}
          />
        </div>

        <label className="ml-auto inline-flex items-center gap-2 body-font text-xs text-zinc-500">
          <input
            type="checkbox"
            checked={onlyUnassigned}
            onChange={(e) => setOnlyUnassigned(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-zinc-300"
          />
          Only without a card
        </label>
      </div>

      {kind === "student" && grades.length > 0 && (
        <div className="mt-4 space-y-3 border-t border-zinc-100 pt-4">
          <GradeLevelPills
            grades={grades}
            value={gradeId}
            onChange={(id) => {
              setGradeId(id);
              setSectionId("");
            }}
          />
          {gradeId && filteredSections.length > 0 && (
            <SelectorRow label="Class">
              {filteredSections.map((s) => (
                <Pill
                  key={s.id}
                  label={s.name}
                  active={sectionId === s.id}
                  onClick={() => setSectionId(s.id)}
                />
              ))}
            </SelectorRow>
          )}
        </div>
      )}

      {/* People grid */}
      <div className="mt-4">
        {loading ? (
          <TableSkeleton columns={3} minWidth="640px" />
        ) : shown.length === 0 ? (
          <p className="body-font py-12 text-center text-sm text-zinc-400">
            {onlyUnassigned
              ? "Everyone in this view already has a card."
              : "No people match this filter."}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((p) => {
              const card = cardFor.get(p.id);
              return (
                <div
                  key={p.id}
                  className="flex items-center gap-3 rounded-2xl border border-zinc-200/70 bg-white p-3.5"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
                    <UserRound size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="atlas-font truncate text-sm font-black text-[#1A1020]">
                      {p.name}
                    </p>
                    <p className="body-font truncate text-[11px] text-zinc-400">
                      {p.subtitle}
                    </p>
                  </div>
                  {card ? (
                    <div className="flex flex-col items-end gap-1">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
                        <CreditCard size={11} />
                        {card.cardNumber}
                      </span>
                      <button
                        onClick={() => unassign(card)}
                        disabled={busyId === card.id}
                        className="body-font text-[11px] font-semibold text-zinc-400 hover:text-rose-600 disabled:opacity-50"
                      >
                        {busyId === card.id ? "…" : "Unassign"}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setScanFor(p)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#427AB5] px-3 py-2 body-font text-xs font-semibold text-white transition hover:opacity-90"
                    >
                      <Radio size={13} /> Assign
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {scanFor && (
        <ScanAssignModal
          person={scanFor}
          existingCards={cards}
          onClose={() => setScanFor(null)}
          onDone={onChanged}
          tenantId={tenantId}
        />
      )}
    </SketchCard>
  );
}

/* ─── Register tab: student e-Registration pipeline ─────────────────────────
   3 stages, gated purely on Student.photoUrl / Student.card — no Card row is
   created until an actual physical card is scanned (via the existing
   ScanAssignModal below), so this never touches Card creation/DTOs.

   The photo stage runs as a "capture session": once started, the camera
   modal chains automatically from one un-photographed student to the next,
   so the operator never has to leave the capture flow to pick the next
   name — the queue advances the instant a photo is saved.              */

type RegisterStage = "no-photo" | "ready" | "linked";

const REGISTER_STAGES: {
  key: RegisterStage;
  label: string;
  hint: string;
  icon: React.ReactNode;
}[] = [
  {
    key: "no-photo",
    label: "Capture Photo",
    hint: "Take a photo for each student using the camera linked to this workstation. Every capture is saved immediately.",
    icon: <Camera size={13} />,
  },
  {
    key: "ready",
    label: "Ready to Print",
    hint: "Photo is on file — these students are waiting for a physical card to be linked.",
    icon: <IdCard size={13} />,
  },
  {
    key: "linked",
    label: "Card Linked",
    hint: "Fully registered: photo captured and a physical card is linked.",
    icon: <Check size={13} />,
  },
];

function RegisterStepper({
  active,
  onSelect,
  counts,
}: {
  active: RegisterStage;
  onSelect: (k: RegisterStage) => void;
  counts: Record<RegisterStage, number>;
}) {
  return (
    <div className="flex flex-wrap items-stretch gap-0.5 rounded-2xl bg-zinc-50 p-1">
      {REGISTER_STAGES.map((s, i) => {
        const isActive = s.key === active;
        return (
          <button
            key={s.key}
            onClick={() => onSelect(s.key)}
            className={`flex flex-1 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left transition-colors ${
              isActive ? "bg-white shadow-sm" : "hover:bg-white/60"
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full body-font text-xs font-bold ${
                isActive
                  ? "bg-[#427AB5] text-white"
                  : "bg-zinc-200/70 text-zinc-500"
              }`}
            >
              {i + 1}
            </span>
            <span className="min-w-0">
              <span
                className={`atlas-font block truncate text-xs font-black ${
                  isActive ? "text-[#1A1020]" : "text-zinc-500"
                }`}
              >
                {s.label}
              </span>
              <span className="body-font block text-[11px] text-zinc-400">
                {counts[s.key]} {counts[s.key] === 1 ? "student" : "students"}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function SessionBar({
  index,
  total,
  studentName,
  onStop,
}: {
  index: number;
  total: number;
  studentName: string;
  onStop: () => void;
}) {
  const pct = total > 0 ? Math.round((index / total) * 100) : 0;
  return (
    <div className="mb-4 flex items-center gap-3 rounded-2xl border border-[#427AB5]/25 bg-[#427AB5]/5 px-4 py-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#427AB5] text-white">
        <Camera size={15} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="atlas-font truncate text-xs font-black text-[#1A1020]">
          Capture session — now photographing {studentName}
        </p>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white">
          <div
            className="h-full rounded-full bg-[#427AB5] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <span className="body-font shrink-0 text-xs font-semibold text-zinc-500">
        {index + 1} of {total}
      </span>
      <button
        onClick={onStop}
        className="shrink-0 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-[11px] font-semibold text-zinc-500 hover:bg-zinc-50"
      >
        End session
      </button>
    </div>
  );
}

function RegisterBoard({
  cards,
  onChanged,
  cardBusyId,
  onCardStatus,
  onCardUnassign,
  onCardDelete,
  tenantId,
}: {
  cards: Card[];
  onChanged: () => void;
  cardBusyId: string | null;
  onCardStatus: (card: Card, s: CardStatus) => void;
  onCardUnassign: (card: Card) => void;
  onCardDelete: (card: Card) => void;
  tenantId?: string;
}) {
  const [stage, setStage] = useState<RegisterStage>("no-photo");
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState<{ noPhoto: number; ready: number; linked: number }>({
    noPhoto: 0,
    ready: 0,
    linked: 0,
  });
  const [captureFor, setCaptureFor] = useState<Student | null>(null);
  const [previewFor, setPreviewFor] = useState<Student | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<{ done: number; total: number } | null>(
    null,
  );
  const [exportError, setExportError] = useState<string | null>(null);
  const [scanFor, setScanFor] = useState<Person | null>(null);

  // Capture session — chains the camera modal across a queue of students so
  // the operator can keep shooting without returning to the roster each time.
  const [session, setSession] = useState<{ queue: Student[]; index: number } | null>(
    null,
  );

  // Grade/section pills — same pattern as AssignBoard above.
  const [gradeId, setGradeId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [grades, setGrades] = useState<Grade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const defaultedRef = useRef(false);

  useEffect(() => {
    getGrades(undefined, undefined, tenantId)
      .then((r) =>
        setGrades(
          ((r.items ?? r.data ?? []) as Grade[]).slice().sort((a, b) => a.level - b.level),
        ),
      )
      .catch(() => {});
    getSections(undefined, undefined, tenantId)
      .then((r) =>
        setSections(
          ((r.items ?? r.data ?? []) as Section[])
            .slice()
            .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
        ),
      )
      .catch(() => {});
  }, [tenantId]);

  // Default grade AND class together, atomically, once both lists have
  // loaded — defaulting them from two separate effects raced (the grade
  // could default before sections arrived, so the class pill never got a
  // valid section to land on and stayed unselected).
  useEffect(() => {
    if (defaultedRef.current || grades.length === 0 || sections.length === 0) return;
    defaultedRef.current = true;
    const firstGrade = grades[0];
    setGradeId(firstGrade.id);
    const firstSection = sections.find((sec) => sec.gradeId === firstGrade.id);
    if (firstSection) setSectionId(firstSection.id);
  }, [grades, sections]);

  const filteredSections = useMemo(
    () => (gradeId ? sections.filter((sec) => sec.gradeId === gradeId) : sections),
    [sections, gradeId],
  );

  // Keeps the class selection valid when the grade pill is switched by hand.
  useEffect(() => {
    if (!defaultedRef.current || filteredSections.length === 0) return;
    if (!filteredSections.some((sec) => sec.id === sectionId)) {
      setSectionId(filteredSections[0].id);
    }
  }, [filteredSections, sectionId]);

  const cardFor = useMemo(() => {
    const m = new Map<string, Card>();
    for (const c of cards) if (c.studentId) m.set(c.studentId, c);
    return m;
  }, [cards]);

  // Grade/section default the moment grades+sections load, which can fire a
  // second (filtered) request while the first (unfiltered, gradeId="") one
  // is still in flight. Without a staleness guard, whichever resolves last
  // wins — so the unfiltered response can silently overwrite the filtered
  // one, making the grade/class pills look like they're not filtering.
  const countsRequestRef = useRef(0);
  const stageRequestRef = useRef(0);

  const loadCounts = useCallback(() => {
    const requestId = ++countsRequestRef.current;
    const base = { gradeId: gradeId || undefined, sectionId: sectionId || undefined, limit: 1 };
    Promise.all([
      getStudents({ ...base, hasPhoto: false }, undefined, tenantId),
      getStudents({ ...base, hasPhoto: true, hasCard: false }, undefined, tenantId),
      getStudents({ ...base, hasCard: true }, undefined, tenantId),
    ])
      .then(([noPhoto, ready, linked]) => {
        if (requestId !== countsRequestRef.current) return; // a newer request already landed
        setCounts({ noPhoto: noPhoto.total, ready: ready.total, linked: linked.total });
      })
      .catch(() => {});
  }, [gradeId, sectionId, tenantId]);

  const loadStage = useCallback(() => {
    const requestId = ++stageRequestRef.current;
    setLoading(true);
    const base = { gradeId: gradeId || undefined, sectionId: sectionId || undefined, limit: 200 };
    const query =
      stage === "no-photo"
        ? { ...base, hasPhoto: false }
        : stage === "ready"
          ? { ...base, hasPhoto: true, hasCard: false }
          : { ...base, hasCard: true };
    getStudents(query, undefined, tenantId)
      .then((r) => {
        if (requestId !== stageRequestRef.current) return; // a newer request already landed
        setStudents(r.items ?? []);
      })
      .catch(() => {
        if (requestId === stageRequestRef.current) setStudents([]);
      })
      .finally(() => {
        if (requestId === stageRequestRef.current) setLoading(false);
      });
  }, [stage, gradeId, sectionId, tenantId]);

  useEffect(() => {
    loadCounts();
  }, [loadCounts]);
  useEffect(() => {
    loadStage();
  }, [loadStage]);

  function refreshAfterPhotoChange() {
    loadCounts();
    loadStage();
  }

  async function handleExport() {
    setExporting(true);
    setExportError(null);
    setExportProgress(null);
    try {
      const { blob, fileName } = await exportClassCards({
        gradeId: gradeId || undefined,
        sectionId: sectionId || undefined,
        onProgress: (done, total) => setExportProgress({ done, total }),
        studioTenantId: tenantId,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setExportError(e instanceof Error ? e.message : "Export failed.");
    } finally {
      setExporting(false);
      setExportProgress(null);
    }
  }

  const stageCounts: Record<RegisterStage, number> = {
    "no-photo": counts.noPhoto,
    ready: counts.ready,
    linked: counts.linked,
  };

  const classOf = (s: Student) =>
    [s.gradeName, s.sectionName].filter(Boolean).join(" · ") || "No classroom";

  function startSession() {
    if (students.length === 0) return;
    setSession({ queue: students, index: 0 });
    setCaptureFor(students[0]);
  }

  function stopSession() {
    setSession(null);
    setCaptureFor(null);
  }

  // Called by PhotoCaptureModal once a photo has been taken and saved.
  function handlePhotoSaved() {
    refreshAfterPhotoChange();
    if (session) {
      const next = session.index + 1;
      if (next < session.queue.length) {
        setSession({ ...session, index: next });
        setCaptureFor(session.queue[next]);
        return;
      }
      setSession(null);
    }
    setCaptureFor(null);
  }

  const activeStageMeta = REGISTER_STAGES.find((s) => s.key === stage)!;

  return (
    <SketchCard className="bg-white border border-zinc-200/70">
      <RegisterStepper active={stage} onSelect={setStage} counts={stageCounts} />

      <div className="mt-4 space-y-3 border-t border-zinc-100 pt-4">
        <GradeLevelPills
          grades={grades}
          value={gradeId}
          onChange={(id) => {
            setGradeId(id);
            setSectionId("");
          }}
        />
        {gradeId && filteredSections.length > 0 && (
          <SelectorRow label="Class">
            {filteredSections.map((sec) => (
              <Pill
                key={sec.id}
                label={sec.name}
                active={sectionId === sec.id}
                onClick={() => setSectionId(sec.id)}
              />
            ))}
          </SelectorRow>
        )}
        <div className="flex items-center justify-between gap-3">
          <p className="body-font text-[11px] text-zinc-400">
            Exports every photographed student in this class as printable front/back card
            images.
          </p>
          <button
            onClick={handleExport}
            disabled={exporting || !gradeId || !sectionId}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 body-font text-xs font-semibold text-zinc-600 transition hover:bg-zinc-50 disabled:opacity-40"
          >
            {exporting ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Download size={13} />
            )}
            {exporting
              ? exportProgress
                ? `Exporting ${exportProgress.done}/${exportProgress.total}…`
                : "Exporting…"
              : "Export cards (ZIP)"}
          </button>
        </div>
        {exportError && <p className="body-font text-xs text-rose-600">{exportError}</p>}
      </div>

      <div className="mt-4 flex items-start justify-between gap-3 rounded-xl bg-zinc-50/70 px-3.5 py-2.5">
        <p className="body-font flex items-start gap-2 text-xs text-zinc-500">
          <span className="mt-0.5 shrink-0 text-zinc-400">{activeStageMeta.icon}</span>
          {activeStageMeta.hint}
        </p>
        {stage === "no-photo" && !session && students.length > 0 && !loading && (
          <button
            onClick={startSession}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#427AB5] px-3.5 py-2 body-font text-xs font-semibold text-white transition hover:opacity-90"
          >
            <PlayCircle size={14} /> Start capture session
          </button>
        )}
      </div>

      {session && captureFor && (
        <div className="mt-4">
          <SessionBar
            index={session.index}
            total={session.queue.length}
            studentName={`${captureFor.firstName} ${captureFor.lastName}`.trim()}
            onStop={stopSession}
          />
        </div>
      )}

      <div className="mt-4">
        {loading ? (
          <TableSkeleton columns={3} minWidth="640px" />
        ) : students.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 text-zinc-300">
              {stage === "no-photo" ? (
                <Camera size={17} />
              ) : stage === "ready" ? (
                <IdCard size={17} />
              ) : (
                <CheckCircle2 size={17} />
              )}
            </span>
            <p className="body-font text-sm text-zinc-400">
              {stage === "no-photo"
                ? "Every student in this class has a photo on file."
                : stage === "ready"
                  ? "No students are waiting on a physical card."
                  : "No student cards linked yet."}
            </p>
          </div>
        ) : stage === "linked" ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b border-zinc-100">
                  <th className="body-font w-12 py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Photo
                  </th>
                  <th className="body-font py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Name
                  </th>
                  <th className="body-font py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Student ID
                  </th>
                  <th className="body-font py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Class
                  </th>
                  <th className="body-font py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Card Number
                  </th>
                  <th className="body-font py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Status
                  </th>
                  <th className="body-font py-2 text-right text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {students.map((s) => {
                  const card = cardFor.get(s.id);
                  if (!card) return null;
                  const busy = cardBusyId === card.id;
                  return (
                    <tr key={card.id} className="transition-colors hover:bg-zinc-50/70">
                      <td className="py-2.5 pr-3">
                        {s.photoUrl ? (
                          <button
                            onClick={() => setPreviewFor(s)}
                            title="Preview virtual card"
                            className="block rounded-full transition-shadow hover:ring-2 hover:ring-[#427AB5]/40"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={s.photoUrl}
                              alt={s.firstName}
                              className="h-9 w-9 rounded-full object-cover"
                            />
                          </button>
                        ) : (
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
                            <ImageOff size={14} />
                          </span>
                        )}
                      </td>
                      <td className="body-font py-2.5 pr-3 text-sm font-semibold text-[#1A1020]">
                        {s.firstName} {s.lastName}
                      </td>
                      <td className="body-font py-2.5 pr-3 font-mono text-xs text-zinc-500">
                        {s.studentId}
                      </td>
                      <td className="body-font py-2.5 pr-3 text-xs text-zinc-500">{classOf(s)}</td>
                      <td className="body-font py-2.5 pr-3 font-mono text-xs font-semibold text-[#1A1020]">
                        #{card.cardNumber}
                      </td>
                      <td className="py-2.5 pr-3">
                        <select
                          value={card.status}
                          disabled={busy}
                          onChange={(e) => onCardStatus(card, e.target.value as CardStatus)}
                          className={`cursor-pointer rounded-full border-0 px-2 py-1 body-font text-[11px] font-semibold outline-none ${CARD_STATUS_META[card.status].tone}`}
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {CARD_STATUS_META[st].label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {busy && <Loader2 size={13} className="animate-spin text-zinc-300" />}
                          <button
                            onClick={() => setPreviewFor(s)}
                            title="Preview virtual card"
                            className="rounded-lg border border-zinc-200 p-2 text-zinc-500 hover:bg-zinc-50"
                          >
                            <Eye size={13} />
                          </button>
                          <button
                            onClick={() => onCardUnassign(card)}
                            disabled={busy}
                            className="rounded-lg border border-zinc-200 px-2.5 py-1.5 body-font text-[11px] font-semibold text-zinc-500 hover:bg-zinc-50 disabled:opacity-50"
                          >
                            Unassign
                          </button>
                          <button
                            onClick={() => onCardDelete(card)}
                            disabled={busy}
                            title="Delete card"
                            className="rounded-lg p-1.5 text-zinc-300 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b border-zinc-100">
                  <th className="body-font w-12 py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Photo
                  </th>
                  <th className="body-font py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Name
                  </th>
                  <th className="body-font py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Student ID
                  </th>
                  <th className="body-font py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Class
                  </th>
                  <th className="body-font py-2 text-right text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {students.map((s) => {
                  const isCurrentCapture = captureFor?.id === s.id && !!session;
                  return (
                    <tr
                      key={s.id}
                      className={`transition-colors ${isCurrentCapture ? "bg-[#427AB5]/5" : "hover:bg-zinc-50/70"}`}
                    >
                      <td className="py-2.5 pr-3">
                        {s.photoUrl ? (
                          <button
                            onClick={() => setPreviewFor(s)}
                            title="Preview virtual card"
                            className="block rounded-full transition-shadow hover:ring-2 hover:ring-[#427AB5]/40"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={s.photoUrl}
                              alt={s.firstName}
                              className="h-9 w-9 rounded-full object-cover"
                            />
                          </button>
                        ) : (
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
                            <ImageOff size={14} />
                          </span>
                        )}
                      </td>
                      <td className="body-font py-2.5 pr-3 text-sm font-semibold text-[#1A1020]">
                        {s.firstName} {s.lastName}
                      </td>
                      <td className="body-font py-2.5 pr-3 font-mono text-xs text-zinc-500">
                        {s.studentId}
                      </td>
                      <td className="body-font py-2.5 pr-3 text-xs text-zinc-500">{classOf(s)}</td>
                      <td className="py-2.5 text-right">
                        {stage === "no-photo" ? (
                          <button
                            onClick={() => setCaptureFor(s)}
                            disabled={!!session}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#427AB5] px-3 py-1.5 body-font text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
                          >
                            <Camera size={13} /> Capture
                          </button>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setPreviewFor(s)}
                              title="Preview virtual card"
                              className="rounded-lg border border-zinc-200 p-2 text-zinc-500 hover:bg-zinc-50"
                            >
                              <Eye size={13} />
                            </button>
                            <button
                              onClick={() => setCaptureFor(s)}
                              title="Retake photo"
                              className="rounded-lg border border-zinc-200 p-2 text-zinc-500 hover:bg-zinc-50"
                            >
                              <RotateCcw size={13} />
                            </button>
                            <button
                              onClick={() =>
                                setScanFor({
                                  id: s.id,
                                  name: `${s.firstName} ${s.lastName}`.trim(),
                                  kind: "student",
                                  subtitle: [s.studentId, classOf(s)].filter(Boolean).join(" · "),
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#427AB5] px-3 py-1.5 body-font text-xs font-semibold text-white transition hover:opacity-90"
                            >
                              <Radio size={13} /> Link Card
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {captureFor && (
        <PhotoCaptureModal
          student={captureFor}
          onClose={() => {
            // Manually closing mid-session ends the session too.
            setCaptureFor(null);
            setSession(null);
          }}
          onSaved={handlePhotoSaved}
          tenantId={tenantId}
        />
      )}
      {previewFor && (
        <CardPreviewModal student={previewFor} onClose={() => setPreviewFor(null)} tenantId={tenantId} />
      )}
      {scanFor && (
        <ScanAssignModal
          person={scanFor}
          existingCards={cards}
          onClose={() => setScanFor(null)}
          onDone={() => {
            onChanged();
            refreshAfterPhotoChange();
          }}
          tenantId={tenantId}
        />
      )}
    </SketchCard>
  );
}

function AssignModal({
  card,
  onClose,
  onAssigned,
  tenantId,
}: {
  card: Card;
  onClose: () => void;
  onAssigned: () => void;
  tenantId?: string;
}) {
  const isStudent = card.cardType === "STUDENT";
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState<
    { id: string; label: string; sub?: string }[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const run = isStudent
      ? getStudents({ search: search || undefined, limit: 20 }, undefined, tenantId).then((r) =>
          (r.items ?? []).map((s) => ({
            id: s.id,
            label: `${s.firstName} ${s.lastName}`.trim(),
            sub: [s.studentId, s.gradeName, s.sectionName]
              .filter(Boolean)
              .join(" · "),
          })),
        )
      : getTeachers({ search: search || undefined, limit: 20 }, undefined, tenantId).then((r) =>
          (r.items ?? []).map((t) => ({
            id: t.id,
            label: `${t.firstName} ${t.lastName}`.trim(),
            sub: t.teacherId || t.email,
          })),
        );
    run
      .then(setOptions)
      .catch(() => setOptions([]))
      .finally(() => setLoading(false));
  }, [search, isStudent, tenantId]);

  async function assign(ownerId: string) {
    setSaving(true);
    setError(null);
    try {
      await updateCard(
        card.id,
        isStudent ? { studentId: ownerId } : { teacherId: ownerId },
        tenantId,
      );
      onAssigned();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not assign this card.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/25 p-4 pt-24"
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3.5">
          <h2 className="atlas-font text-sm font-black text-[#1A1020]">
            Assign card{" "}
            <span className="font-mono">{card.cardNumber}</span>
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-700">
            <X size={16} />
          </button>
        </div>
        <div className="p-5">
          <div className="relative">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${isStudent ? "students" : "teachers"}…`}
              className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-8 pr-3 body-font text-sm outline-none focus:border-[#427AB5]"
            />
          </div>
          {error && <p className="body-font mt-2 text-xs text-rose-600">{error}</p>}
          <div className="mt-3 max-h-72 space-y-1 overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-6">
                <Loader2 size={16} className="animate-spin text-zinc-300" />
              </div>
            ) : options.length === 0 ? (
              <p className="body-font py-6 text-center text-xs text-zinc-400">
                No matches.
              </p>
            ) : (
              options.map((o) => (
                <button
                  key={o.id}
                  disabled={saving}
                  onClick={() => assign(o.id)}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors hover:bg-zinc-50 disabled:opacity-50"
                >
                  <span>
                    <span className="body-font block text-sm font-medium text-[#1A1020]">
                      {o.label}
                    </span>
                    {o.sub && (
                      <span className="body-font block text-[11px] text-zinc-400">
                        {o.sub}
                      </span>
                    )}
                  </span>
                  <UserPlus size={13} className="text-zinc-300" />
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Register modal (manual single card) ───────────────────────────────── */

function CreateModal({
  onClose,
  onCreated,
  tenantId,
}: {
  onClose: () => void;
  onCreated: () => void;
  tenantId?: string;
}) {
  const [cardNumber, setCardNumber] = useState("");
  const [cardType, setCardType] = useState<CardType>("STUDENT");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!cardNumber.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await createCard(
        {
          cardNumber: cardNumber.trim(),
          cardType,
          notes: notes || undefined,
        },
        tenantId,
      );
      onCreated();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the card.");
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    "w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none focus:border-[#427AB5]";

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/25 p-4 pt-24"
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3.5">
          <h2 className="atlas-font text-sm font-black text-[#1A1020]">
            Register a card
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-700">
            <X size={16} />
          </button>
        </div>
        <div className="space-y-3 p-5">
          <label className="block">
            <span className="body-font text-xs font-medium text-zinc-500">
              Card number (UID)
            </span>
            <input
              autoFocus
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              placeholder="Scan or type — e.g. A1B2C3D4"
              className={`mt-1 font-mono ${inputCls}`}
            />
          </label>
          <label className="block">
            <span className="body-font text-xs font-medium text-zinc-500">
              Card type
            </span>
            <select
              value={cardType}
              onChange={(e) => setCardType(e.target.value as CardType)}
              className={`mt-1 ${inputCls}`}
            >
              {CARD_TYPES.map((t) => (
                <option key={t} value={t}>
                  {titleCase(t)}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="body-font text-xs font-medium text-zinc-500">
              Notes <span className="text-zinc-300">(optional)</span>
            </span>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          {error && <p className="body-font text-xs text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button
              onClick={onClose}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs text-zinc-500 hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              onClick={submit}
              disabled={saving || !cardNumber.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#427AB5] px-3 py-1.5 body-font text-xs font-semibold text-white disabled:opacity-50"
            >
              {saving && <Loader2 size={12} className="animate-spin" />}
              Register
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Page ───────────────────────────────────────────────────────────────── */

export default function CardManagementSketch({ tenantId }: { tenantId?: string } = {}) {
  const [tab, setTab] = useState<"register" | "cards" | "assign">("register");
  const [cards, setCards] = useState<Card[]>([]);
  const [stats, setStats] = useState<CardStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<CardStatus | "">("");
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [assignCard, setAssignCard] = useState<Card | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [activating, setActivating] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([getCards(undefined, tenantId), getCardStatistics(tenantId).catch(() => null)])
      .then(([c, s]) => {
        setCards(c);
        setStats(s);
      })
      .finally(() => setLoading(false));
  }, [tenantId]);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(card: Card, status: CardStatus) {
    setBusyId(card.id);
    try {
      await updateCard(card.id, { status }, tenantId);
      setCards((prev) =>
        prev.map((c) => (c.id === card.id ? { ...c, status } : c)),
      );
    } catch {
      load();
    } finally {
      setBusyId(null);
    }
  }

  async function unassign(card: Card) {
    setBusyId(card.id);
    try {
      await updateCard(card.id, { studentId: null, teacherId: null }, tenantId);
      load();
    } catch {
      load();
    } finally {
      setBusyId(null);
    }
  }

  async function remove(card: Card) {
    if (!confirm(`Delete card ${card.cardNumber}? This cannot be undone.`)) return;
    setBusyId(card.id);
    try {
      await deleteCard(card.id, tenantId);
      setCards((prev) => prev.filter((c) => c.id !== card.id));
    } catch {
      load();
    } finally {
      setBusyId(null);
    }
  }

  async function activateAssigned() {
    const ids = cards
      .filter((c) => (c.studentId || c.teacherId) && c.status !== "ACTIVE")
      .map((c) => c.id);
    if (ids.length === 0) return;
    setActivating(true);
    try {
      await bulkActivateCards(ids, tenantId);
      load();
    } finally {
      setActivating(false);
    }
  }

  const kpis = useMemo(
    () => [
      {
        label: "Total cards",
        value: stats?.totalCards,
        icon: <CreditCard size={15} />,
        tone: "bg-[#EEF4FB] text-[#406AAF]",
      },
      {
        label: "Active",
        value: stats?.activeCards,
        icon: <CheckCircle2 size={15} />,
        tone: "bg-emerald-50 text-emerald-600",
      },
      {
        label: "Unassigned",
        value: stats?.unassignedCards,
        icon: <Users size={15} />,
        tone: "bg-zinc-100 text-zinc-500",
      },
      {
        label: "Lost / damaged",
        value: stats?.lostOrDamagedCards,
        icon: <AlertTriangle size={15} />,
        tone: "bg-rose-50 text-rose-600",
      },
      {
        label: "New this week",
        value: stats?.newCardsThisWeek,
        icon: <Sparkles size={15} />,
        tone: "bg-amber-50 text-amber-600",
      },
    ],
    [stats],
  );

  const visibleCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      if (unassignedOnly && (c.studentId || c.teacherId)) return false;
      if (!q) return true;
      return (
        c.cardNumber.toLowerCase().includes(q) ||
        (c.notes ?? "").toLowerCase().includes(q) ||
        (cardOwnerName(c) ?? "").toLowerCase().includes(q)
      );
    });
  }, [cards, search, statusFilter, unassignedOnly]);

  const PAGE_SIZE = 24;
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(visibleCards.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageCards = visibleCards.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  // Jump back to the first page whenever the filter set changes.
  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, unassignedOnly]);

  const inputCls =
    "rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-zinc-700 outline-none focus:border-[#427AB5]";

  const TABS: { key: "register" | "cards" | "assign"; label: string; icon: React.ReactNode }[] = [
    { key: "register", label: "Register Students", icon: <Camera size={13} /> },
    { key: "cards", label: "All cards", icon: <IdCard size={13} /> },
    { key: "assign", label: "Assign cards", icon: <Radio size={13} /> },
  ];

  return (
    <div className="space-y-5 p-4 sm:p-6 lg:p-8">
      <AcademicsSectionHeader
        title="Card Management"
        subtitle="Register, assign and track the physical scan cards used at the campus check-in gates."
        breadcrumbs={["Tools", "Cards"]}
        actions={
          <>
            <button
              onClick={() => setShowImport(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 body-font text-xs font-semibold text-zinc-600 transition hover:bg-zinc-50"
            >
              <Upload size={13} /> Import cards
            </button>
            <button
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#427AB5] px-3.5 py-2 body-font text-xs font-semibold text-white transition hover:opacity-90"
            >
              <Plus size={13} /> Register card
            </button>
          </>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="rounded-2xl border border-zinc-200/70 bg-white p-4"
          >
            <div className="flex items-center justify-between">
              <p className="body-font text-xs font-medium text-zinc-400">
                {k.label}
              </p>
              <span className={`flex h-6 w-6 items-center justify-center rounded-lg ${k.tone}`}>
                {k.icon}
              </span>
            </div>
            <p className="atlas-font mt-1.5 text-2xl font-black text-[#1A1020]">
              {loading || k.value == null ? "—" : k.value}
            </p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-zinc-200">
        {TABS.map(({ key, label, icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 body-font text-sm font-semibold transition-colors ${
              tab === key
                ? "border-[#427AB5] text-[#1A1020]"
                : "border-transparent text-zinc-400 hover:text-zinc-700"
            }`}
          >
            <span className={tab === key ? "text-[#427AB5]" : "text-zinc-300"}>{icon}</span>
            {label}
          </button>
        ))}
      </div>

      {tab === "register" ? (
        <RegisterBoard
          cards={cards}
          onChanged={load}
          cardBusyId={busyId}
          onCardStatus={setStatus}
          onCardUnassign={unassign}
          onCardDelete={remove}
          tenantId={tenantId}
        />
      ) : tab === "cards" ? (
        <SketchCard className="bg-white border border-zinc-200/70">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search
                size={13}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search number, owner or notes…"
                className={`${inputCls} w-64 pl-8`}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as CardStatus | "")
              }
              className={inputCls}
            >
              <option value="">Any status</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {CARD_STATUS_META[s].label}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-2 body-font text-xs text-zinc-500">
              <input
                type="checkbox"
                checked={unassignedOnly}
                onChange={(e) => setUnassignedOnly(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-zinc-300"
              />
              Unassigned only
            </label>
            <button
              onClick={() => setShowImport(true)}
              className="inline-flex items-center gap-1.5 body-font text-xs font-semibold text-[#406AAF] hover:underline"
            >
              <Upload size={12} /> Import a batch
            </button>
            <button
              onClick={activateAssigned}
              disabled={activating}
              className="ml-auto inline-flex items-center gap-1.5 body-font text-xs font-semibold text-[#406AAF] hover:underline disabled:opacity-50"
            >
              {activating && <Loader2 size={12} className="animate-spin" />}
              Activate all assigned
            </button>
          </div>

          <div className="mt-4">
            {loading ? (
              <TableSkeleton columns={4} minWidth="720px" />
            ) : visibleCards.length === 0 ? (
              <p className="body-font py-12 text-center text-sm text-zinc-400">
                No cards match this filter.
              </p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left">
                    <thead>
                      <tr className="border-b border-zinc-100">
                        <th className="body-font w-11 py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                          Type
                        </th>
                        <th className="body-font py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                          Card Number
                        </th>
                        <th className="body-font py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                          Owner
                        </th>
                        <th className="body-font py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                          Status
                        </th>
                        <th className="body-font py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                          Last Used
                        </th>
                        <th className="body-font py-2 text-right text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {pageCards.map((card) => {
                        const owner = cardOwnerName(card);
                        const assignable =
                          card.cardType === "STUDENT" || card.cardType === "TEACHER";
                        const busy = busyId === card.id;
                        return (
                          <tr key={card.id} className="transition-colors hover:bg-zinc-50/70">
                            <td className="py-2.5 pr-3">
                              <span
                                className={`flex h-8 w-8 items-center justify-center rounded-lg ${TYPE_TONE[card.cardType]}`}
                              >
                                <IdCard size={14} />
                              </span>
                            </td>
                            <td className="py-2.5 pr-3">
                              <p className="body-font font-mono text-sm font-semibold text-[#1A1020]">
                                #{card.cardNumber}
                              </p>
                              <p className="body-font text-[10px] font-medium uppercase tracking-wide text-zinc-400">
                                {titleCase(card.cardType)}
                              </p>
                            </td>
                            <td className="body-font py-2.5 pr-3 text-sm text-zinc-700">
                              {owner ?? <span className="text-zinc-300">Unassigned</span>}
                            </td>
                            <td className="py-2.5 pr-3">
                              <select
                                value={card.status}
                                disabled={busy}
                                onChange={(e) => setStatus(card, e.target.value as CardStatus)}
                                className={`cursor-pointer rounded-full border-0 px-2 py-1 body-font text-[11px] font-semibold outline-none ${CARD_STATUS_META[card.status].tone}`}
                              >
                                {STATUS_OPTIONS.map((s) => (
                                  <option key={s} value={s}>
                                    {CARD_STATUS_META[s].label}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="body-font py-2.5 pr-3 text-xs text-zinc-400">
                              {fmtDate(card.lastUsedAt)}
                            </td>
                            <td className="py-2.5 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {busy && (
                                  <Loader2 size={13} className="animate-spin text-zinc-300" />
                                )}
                                {assignable &&
                                  (owner ? (
                                    <button
                                      onClick={() => unassign(card)}
                                      disabled={busy}
                                      className="rounded-lg border border-zinc-200 px-2.5 py-1.5 body-font text-[11px] font-semibold text-zinc-500 hover:bg-zinc-50 disabled:opacity-50"
                                    >
                                      Unassign
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => setAssignCard(card)}
                                      disabled={busy}
                                      className="inline-flex items-center gap-1 rounded-lg bg-[#EEF4FB] px-2.5 py-1.5 body-font text-[11px] font-semibold text-[#406AAF] hover:bg-[#e2edf9] disabled:opacity-50"
                                    >
                                      <UserPlus size={12} /> Assign
                                    </button>
                                  ))}
                                <button
                                  onClick={() => remove(card)}
                                  disabled={busy}
                                  title="Delete card"
                                  className="rounded-lg p-1.5 text-zinc-300 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {visibleCards.length > PAGE_SIZE && (
                  <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-4">
                    <p className="body-font text-xs text-zinc-400">
                      {(safePage - 1) * PAGE_SIZE + 1}–
                      {Math.min(safePage * PAGE_SIZE, visibleCards.length)} of{" "}
                      {visibleCards.length}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={safePage <= 1}
                        className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
                      >
                        Previous
                      </button>
                      <span className="body-font px-2 text-xs text-zinc-500">
                        Page {safePage} of {totalPages}
                      </span>
                      <button
                        onClick={() =>
                          setPage((p) => Math.min(totalPages, p + 1))
                        }
                        disabled={safePage >= totalPages}
                        className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </SketchCard>
      ) : (
        <AssignBoard cards={cards} onChanged={load} tenantId={tenantId} />
      )}

      {assignCard && (
        <AssignModal
          card={assignCard}
          onClose={() => setAssignCard(null)}
          onAssigned={load}
          tenantId={tenantId}
        />
      )}
      {showCreate && (
        <CreateModal onClose={() => setShowCreate(false)} onCreated={load} tenantId={tenantId} />
      )}
      <BulkUploadModal
        type="cards"
        isOpen={showImport}
        onClose={() => setShowImport(false)}
        onSuccess={load}
      />
    </div>
  );
}