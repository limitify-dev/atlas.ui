"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  ChevronRight,
  FileSpreadsheet,
  Plus,
  Search,
  X,
} from "lucide-react";
import AcademicsStatusBadge from "@/components/admin/academics/shared/AcademicsStatusBadge";

type CatalogItem = {
  id: string;
  accessionNo: string;
  title: string;
  resourceType: "Textbook" | "Supplementary" | "Reference" | "Non-Book";
  subject: string;
  classLevel: string;
  language: "English" | "Kinyarwanda" | "French";
  totalCopies: number;
  availableCopies: number;
  location: string;
  rebLinked: boolean;
};
type CopyStatus = "AVAILABLE" | "ISSUED" | "RESERVED" | "MAINTENANCE";
type CopyRecord = {
  copyCode: string;
  status: CopyStatus;
  shelf: string;
  addedOn: string;
};

const catalogData: CatalogItem[] = [
  // Mathematics
  {
    id: "CAT-001",
    accessionNo: "ACC-2026-0012",
    title: "Mathematics for Secondary One",
    resourceType: "Textbook",
    subject: "Mathematics",
    classLevel: "S1",
    language: "English",
    totalCopies: 86,
    availableCopies: 23,
    location: "Shelf A1",
    rebLinked: true,
  },
  {
    id: "CAT-002",
    accessionNo: "ACC-2026-0014",
    title: "Algebra & Statistics for S2",
    resourceType: "Textbook",
    subject: "Mathematics",
    classLevel: "S2",
    language: "English",
    totalCopies: 74,
    availableCopies: 32,
    location: "Shelf A2",
    rebLinked: true,
  },
  {
    id: "CAT-003",
    accessionNo: "ACC-2026-0015",
    title: "Advanced Mathematics S5",
    resourceType: "Textbook",
    subject: "Mathematics",
    classLevel: "S5",
    language: "English",
    totalCopies: 50,
    availableCopies: 44,
    location: "Shelf A4",
    rebLinked: true,
  },
  {
    id: "CAT-004",
    accessionNo: "ACC-2026-0016",
    title: "Mathematics Practice Workbook",
    resourceType: "Supplementary",
    subject: "Mathematics",
    classLevel: "S1",
    language: "English",
    totalCopies: 60,
    availableCopies: 7,
    location: "Shelf A1",
    rebLinked: false,
  },

  // Sciences
  {
    id: "CAT-005",
    accessionNo: "ACC-2026-0020",
    title: "Integrated Science Practical Workbook",
    resourceType: "Supplementary",
    subject: "Sciences",
    classLevel: "S2",
    language: "English",
    totalCopies: 64,
    availableCopies: 8,
    location: "Shelf B2",
    rebLinked: true,
  },
  {
    id: "CAT-006",
    accessionNo: "ACC-2026-0021",
    title: "Biology for Senior Three",
    resourceType: "Textbook",
    subject: "Sciences",
    classLevel: "S3",
    language: "English",
    totalCopies: 55,
    availableCopies: 31,
    location: "Shelf B3",
    rebLinked: true,
  },
  {
    id: "CAT-007",
    accessionNo: "ACC-2026-0022",
    title: "Physics S4 Advanced",
    resourceType: "Textbook",
    subject: "Sciences",
    classLevel: "S4",
    language: "English",
    totalCopies: 42,
    availableCopies: 38,
    location: "Shelf B4",
    rebLinked: true,
  },
  {
    id: "CAT-008",
    accessionNo: "ACC-2026-0023",
    title: "Chemistry for S5",
    resourceType: "Textbook",
    subject: "Sciences",
    classLevel: "S5",
    language: "English",
    totalCopies: 38,
    availableCopies: 34,
    location: "Shelf B5",
    rebLinked: true,
  },

  // Languages
  {
    id: "CAT-009",
    accessionNo: "ACC-2026-0030",
    title: "English Reading for P4",
    resourceType: "Textbook",
    subject: "Languages",
    classLevel: "P4",
    language: "English",
    totalCopies: 90,
    availableCopies: 45,
    location: "Shelf C1",
    rebLinked: true,
  },
  {
    id: "CAT-010",
    accessionNo: "ACC-2026-0031",
    title: "Kinyarwanda Ireme P5",
    resourceType: "Textbook",
    subject: "Languages",
    classLevel: "P5",
    language: "Kinyarwanda",
    totalCopies: 82,
    availableCopies: 66,
    location: "Shelf C2",
    rebLinked: true,
  },
  {
    id: "CAT-011",
    accessionNo: "ACC-2026-0032",
    title: "French Intermédiaire S3",
    resourceType: "Textbook",
    subject: "Languages",
    classLevel: "S3",
    language: "French",
    totalCopies: 48,
    availableCopies: 39,
    location: "Shelf C3",
    rebLinked: true,
  },
  {
    id: "CAT-012",
    accessionNo: "ACC-2026-0033",
    title: "Oxford Student Dictionary",
    resourceType: "Reference",
    subject: "Languages",
    classLevel: "All",
    language: "English",
    totalCopies: 40,
    availableCopies: 31,
    location: "Reference Desk",
    rebLinked: false,
  },
  {
    id: "CAT-013",
    accessionNo: "ACC-2026-0034",
    title: "English Creative Writing S4",
    resourceType: "Supplementary",
    subject: "Languages",
    classLevel: "S4",
    language: "English",
    totalCopies: 36,
    availableCopies: 28,
    location: "Shelf C4",
    rebLinked: true,
  },

  // Geography
  {
    id: "CAT-014",
    accessionNo: "ACC-2026-0040",
    title: "Rwanda Atlas (Schools Edition)",
    resourceType: "Non-Book",
    subject: "Geography",
    classLevel: "All",
    language: "English",
    totalCopies: 24,
    availableCopies: 6,
    location: "Map Cabinet",
    rebLinked: true,
  },
  {
    id: "CAT-015",
    accessionNo: "ACC-2026-0041",
    title: "Human Geography S4",
    resourceType: "Textbook",
    subject: "Geography",
    classLevel: "S4",
    language: "English",
    totalCopies: 38,
    availableCopies: 30,
    location: "Shelf D2",
    rebLinked: true,
  },
  {
    id: "CAT-016",
    accessionNo: "ACC-2026-0042",
    title: "Physical Geography S2",
    resourceType: "Textbook",
    subject: "Geography",
    classLevel: "S2",
    language: "English",
    totalCopies: 56,
    availableCopies: 44,
    location: "Shelf D1",
    rebLinked: true,
  },

  // Humanities
  {
    id: "CAT-017",
    accessionNo: "ACC-2026-0050",
    title: "History of Africa Vol. 1",
    resourceType: "Textbook",
    subject: "Humanities",
    classLevel: "S2",
    language: "English",
    totalCopies: 56,
    availableCopies: 41,
    location: "Shelf E1",
    rebLinked: true,
  },
  {
    id: "CAT-018",
    accessionNo: "ACC-2026-0051",
    title: "Social Studies P3",
    resourceType: "Textbook",
    subject: "Humanities",
    classLevel: "P3",
    language: "Kinyarwanda",
    totalCopies: 95,
    availableCopies: 78,
    location: "Shelf E2",
    rebLinked: true,
  },
  {
    id: "CAT-019",
    accessionNo: "ACC-2026-0052",
    title: "Civic Education S1",
    resourceType: "Textbook",
    subject: "Humanities",
    classLevel: "S1",
    language: "English",
    totalCopies: 68,
    availableCopies: 55,
    location: "Shelf E3",
    rebLinked: true,
  },

  // Religious Studies
  {
    id: "CAT-020",
    accessionNo: "ACC-2026-0060",
    title: "Religious & Moral Education S1",
    resourceType: "Textbook",
    subject: "Religious Studies",
    classLevel: "S1",
    language: "English",
    totalCopies: 70,
    availableCopies: 52,
    location: "Shelf F1",
    rebLinked: true,
  },
  {
    id: "CAT-021",
    accessionNo: "ACC-2026-0061",
    title: "Peace & Values Education P6",
    resourceType: "Textbook",
    subject: "Religious Studies",
    classLevel: "P6",
    language: "Kinyarwanda",
    totalCopies: 88,
    availableCopies: 71,
    location: "Shelf F2",
    rebLinked: true,
  },
];

const CLASS_GROUPS = [
  { label: "Primary (P1–P6)", classes: ["P1", "P2", "P3", "P4", "P5", "P6"] },
  { label: "Lower Secondary (S1–S3)", classes: ["S1", "S2", "S3"] },
  { label: "Upper Secondary (S4–S6)", classes: ["S4", "S5", "S6"] },
  { label: "All Levels", classes: ["All"] },
];

type NavSelection =
  | { type: "all" }
  | { type: "subject"; value: string }
  | { type: "classGroup"; label: string; classes: string[] }
  | { type: "resourceType"; value: string };

function availabilityTone(item: CatalogItem) {
  const ratio = item.availableCopies / item.totalCopies;
  if (ratio <= 0.15) return "danger" as const;
  if (ratio <= 0.35) return "warning" as const;
  return "success" as const;
}

function navMatches(item: CatalogItem, nav: NavSelection): boolean {
  if (nav.type === "all") return true;
  if (nav.type === "subject") return item.subject === nav.value;
  if (nav.type === "classGroup") return nav.classes.includes(item.classLevel);
  if (nav.type === "resourceType") return item.resourceType === nav.value;
  return true;
}

function groupBy<T>(items: T[], key: (item: T) => string): [string, T[]][] {
  const map: Record<string, T[]> = {};
  for (const item of items) {
    const k = key(item);
    if (!map[k]) map[k] = [];
    map[k].push(item);
  }
  return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
}

function formatCurrency(value: number): string {
  return `$${value.toFixed(2)}`;
}

function getBookPrice(item: CatalogItem): number {
  const baseByType: Record<CatalogItem["resourceType"], number> = {
    Textbook: 16.5,
    Supplementary: 12.75,
    Reference: 19.99,
    "Non-Book": 24.5,
  };
  const hash = item.id
    .split("")
    .reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const variation = (hash % 7) * 1.35;
  return baseByType[item.resourceType] + variation;
}

function buildCopyRecords(item: CatalogItem): CopyRecord[] {
  return Array.from({ length: item.totalCopies }, (_, index) => {
    const idx = index + 1;
    const codePrefix = item.accessionNo.replace("ACC-2026-", "CP");
    let status: CopyStatus = "AVAILABLE";
    if (idx > item.availableCopies) status = "ISSUED";
    if (idx % 17 === 0) status = "MAINTENANCE";
    if (idx % 13 === 0) status = "RESERVED";
    return {
      copyCode: `${codePrefix}-${String(idx).padStart(3, "0")}`,
      status,
      shelf: item.location,
      addedOn: "2026-02-12",
    };
  });
}

function copyStatusTone(status: CopyStatus) {
  if (status === "ISSUED") return "warning" as const;
  if (status === "MAINTENANCE") return "danger" as const;
  if (status === "RESERVED") return "primary" as const;
  return "success" as const;
}

function statusPillClass(tone: "success" | "warning" | "danger" | "primary") {
  if (tone === "success") return "!bg-transparent !text-emerald-600";
  if (tone === "warning") return "!bg-transparent !text-yellow-500";
  if (tone === "danger") return "!bg-transparent !text-rose-500";
  return "!bg-transparent !text-sky-700";
}

function CatalogRow({
  item,
  onOpen,
}: {
  item: CatalogItem;
  onOpen: (item: CatalogItem) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className="flex w-full items-center gap-3 border-t border-zinc-100 bg-white px-4 py-3 first:border-t-0 text-left transition-colors hover:bg-zinc-50"
    >
      <BookOpen size={14} className="shrink-0 text-zinc-300" />
      <div className="min-w-0 flex-1">
        <p className="body-font truncate text-sm font-medium text-[#1A1020]">
          {item.title}
        </p>
        <p className="body-font mt-0.5 text-[11px] text-zinc-400">
          {item.accessionNo} &middot; {item.location} &middot; {item.language}
        </p>
      </div>
      <span className="body-font shrink-0 text-[11px] text-zinc-400">
        {item.classLevel}
      </span>
      <AcademicsStatusBadge
        tone={availabilityTone(item)}
        className={statusPillClass(availabilityTone(item))}
      >
        {item.availableCopies}/{item.totalCopies}
      </AcademicsStatusBadge>
      <span className="inline-flex shrink-0 items-center gap-1 body-font text-[11px]">
        <BookMarked
          size={12}
          className={item.rebLinked ? "text-emerald-600" : "text-zinc-300"}
        />
        <span className={item.rebLinked ? "text-emerald-700" : "text-zinc-400"}>
          {item.rebLinked ? "CBC/REB" : "—"}
        </span>
      </span>
    </button>
  );
}

export default function LibraryCatalogManagementPage() {
  const [selectedNav, setSelectedNav] = useState<NavSelection>({ type: "all" });
  const [query, setQuery] = useState("");
  const [activeBook, setActiveBook] = useState<CatalogItem | null>(null);

  const subjects = useMemo(
    () => [...new Set(catalogData.map((i) => i.subject))].sort(),
    [],
  );

  const resourceTypes = useMemo(
    () => [...new Set(catalogData.map((i) => i.resourceType))].sort(),
    [],
  );

  const isSearching = query.trim().length > 0;

  const navFiltered = useMemo(
    () => catalogData.filter((item) => navMatches(item, selectedNav)),
    [selectedNav],
  );

  const displayItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return navFiltered;
    return navFiltered.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.accessionNo.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q),
    );
  }, [navFiltered, query]);

  const groupedRows = useMemo((): [string, CatalogItem[]][] | null => {
    if (isSearching) return null;
    if (selectedNav.type === "all") return null;
    if (selectedNav.type === "subject")
      return groupBy(navFiltered, (i) => i.classLevel);
    return groupBy(navFiltered, (i) => i.subject);
  }, [navFiltered, selectedNav, isSearching]);

  const subjectSummary = useMemo(
    () =>
      subjects.map((subject) => {
        const items = catalogData.filter((i) => i.subject === subject);
        const totalCopies = items.reduce((s, i) => s + i.totalCopies, 0);
        const availCopies = items.reduce((s, i) => s + i.availableCopies, 0);
        const lowStock = items.filter(
          (i) => i.availableCopies / i.totalCopies <= 0.2,
        ).length;
        const pct =
          totalCopies > 0 ? Math.round((availCopies / totalCopies) * 100) : 0;
        return { subject, count: items.length, pct, lowStock };
      }),
    [subjects],
  );

  const selectNav = (nav: NavSelection) => {
    setSelectedNav(nav);
    setQuery("");
  };

  const navLabel =
    selectedNav.type === "all"
      ? "All Resources"
      : selectedNav.type === "subject"
        ? selectedNav.value
        : selectedNav.type === "classGroup"
          ? selectedNav.label
          : selectedNav.value;
  const activeBookCopies = useMemo(
    () => (activeBook ? buildCopyRecords(activeBook) : []),
    [activeBook],
  );
  const activeBookPrice = activeBook ? getBookPrice(activeBook) : 0;
  const activeBookAvailable = activeBookCopies.filter(
    (copy) => copy.status === "AVAILABLE",
  ).length;

  return (
    <div className="space-y-5">
      <section>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">
          Catalog Management
        </h1>
        <p className="mt-2 body-font text-sm text-zinc-500">
          Browse and manage library resources by subject, class level, or
          resource type.
        </p>
      </section>

      {/* Stat cards */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Catalog Resources",
            value: "8,426",
            note: "Books + non-book assets",
          },
          { label: "REB Linked Items", value: "6,182", note: "73% of catalog" },
          {
            label: "Low Availability",
            value: "14",
            note: "Needs replenishment",
          },
          { label: "Pending Intake", value: "54", note: "Awaiting cataloging" },
        ].map((item) => (
          <div key={item.label} className=" bg-white p-4">
            <p className="body-font text-xs text-zinc-400">{item.label}</p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
              {item.value}
            </p>
            <p className="body-font mt-1 text-xs text-zinc-500">{item.note}</p>
          </div>
        ))}
      </section>

      {/* Catalog browser */}
      {activeBook ? (
        <section className="space-y-4 bg-white p-5">
          <button
            type="button"
            onClick={() => setActiveBook(null)}
            className="inline-flex items-center gap-2 body-font text-xs font-semibold text-zinc-700 transition-colors hover:opacity-70 cursor-pointer"
          >
            <ArrowLeft size={13} />
            Back To Catalog
          </button>
          <div>
            <h2 className="atlas-font text-2xl font-black tracking-tight text-[#1A1020]">
              {activeBook.title}
            </h2>
            <p className="mt-1 body-font text-sm text-zinc-500">
              {activeBook.subject} · {activeBook.accessionNo}
            </p>
          </div>
          <div className="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
            <aside className="space-y-4">
              <div className="rounded-lg border border-zinc-200 bg-white p-4">
                <h3 className="atlas-font text-sm font-black text-[#1A1020]">
                  Book Details
                </h3>
                <dl className="mt-3 divide-y divide-zinc-100">
                  {[
                    ["Category", activeBook.resourceType],
                    ["Subject", activeBook.subject],
                    ["Class Level", activeBook.classLevel],
                    ["Language", activeBook.language],
                    ["Location", activeBook.location],
                    ["Price", formatCurrency(activeBookPrice)],
                    ["Total Copies", String(activeBook.totalCopies)],
                    ["Available", String(activeBookAvailable)],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <dt className="body-font text-xs text-zinc-500">
                        {label}
                      </dt>
                      <dd className="body-font text-xs font-semibold text-[#1A1020]">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </aside>

            <section className="rounded-lg border border-zinc-200 bg-white lg:h-136 lg:overflow-hidden lg:flex lg:flex-col">
              <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
                <h3 className="atlas-font text-sm font-black text-[#1A1020]">
                  Copies Inventory
                </h3>
                <span className="rounded-full bg-[#EEF4FB] px-2 py-1 body-font text-[11px] font-semibold text-[#406AAF]">
                  {activeBookCopies.length} items
                </span>
              </div>
              <div className="grid grid-cols-[1.2fr_0.8fr_0.8fr_0.9fr] border-b border-zinc-100 bg-zinc-50 px-4 py-2 body-font text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                <span>Copy Code</span>
                <span>Status</span>
                <span>Shelf</span>
                <span>Added On</span>
              </div>
              <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                {activeBookCopies.map((copy) => (
                  <div
                    key={copy.copyCode}
                    className="grid grid-cols-[1.2fr_0.8fr_0.8fr_0.9fr] items-center border-b border-zinc-100 px-4 py-2.5 body-font text-xs text-[#1A1020]"
                  >
                    <span>{copy.copyCode}</span>
                    <span>
                      <AcademicsStatusBadge
                        tone={copyStatusTone(copy.status)}
                        className={statusPillClass(copyStatusTone(copy.status))}
                      >
                        {copy.status}
                      </AcademicsStatusBadge>
                    </span>
                    <span className="text-zinc-500">{copy.shelf}</span>
                    <span className="text-zinc-500">{copy.addedOn}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </section>
      ) : (
        <div className="flex items-start gap-4">
          {/* ── Left navigation tree ── */}
          <nav className="w-56 shrink-0 rounded-2xl border border-zinc-200/70 bg-white p-3 lg:h-184 lg:overflow-y-auto">
            {/* All Resources */}
            <button
              onClick={() => selectNav({ type: "all" })}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 body-font text-xs transition-colors ${
                selectedNav.type === "all"
                  ? "bg-[#EEF4FB] font-semibold text-[#406AAF]"
                  : "text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              <span>All Resources</span>
              <span className="text-zinc-400">{catalogData.length}</span>
            </button>

            {/* By Subject */}
            <div className="mt-4">
              <p className="mb-1.5 px-2.5 atlas-font text-[10px] font-black uppercase tracking-wider text-zinc-400">
                By Subject
              </p>
              {subjects.map((subject) => {
                const count = catalogData.filter(
                  (i) => i.subject === subject,
                ).length;
                const active =
                  selectedNav.type === "subject" &&
                  selectedNav.value === subject;
                return (
                  <button
                    key={subject}
                    onClick={() =>
                      selectNav({ type: "subject", value: subject })
                    }
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 body-font text-xs transition-colors ${
                      active
                        ? "bg-[#EEF4FB] font-semibold text-[#406AAF]"
                        : "text-zinc-600 hover:bg-zinc-50"
                    }`}
                  >
                    <span>{subject}</span>
                    <span className="text-zinc-400">{count}</span>
                  </button>
                );
              })}
            </div>

            {/* By Class Level */}
            <div className="mt-4">
              <p className="mb-1.5 px-2.5 atlas-font text-[10px] font-black uppercase tracking-wider text-zinc-400">
                By Class Level
              </p>
              {CLASS_GROUPS.map((group) => {
                const count = catalogData.filter((i) =>
                  group.classes.includes(i.classLevel),
                ).length;
                const active =
                  selectedNav.type === "classGroup" &&
                  selectedNav.label === group.label;
                return (
                  <button
                    key={group.label}
                    onClick={() =>
                      selectNav({
                        type: "classGroup",
                        label: group.label,
                        classes: group.classes,
                      })
                    }
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 body-font text-xs transition-colors ${
                      active
                        ? "bg-[#EEF4FB] font-semibold text-[#406AAF]"
                        : "text-zinc-600 hover:bg-zinc-50"
                    }`}
                  >
                    <span>{group.label}</span>
                    <span className="text-zinc-400">{count}</span>
                  </button>
                );
              })}
            </div>

            {/* By Resource Type */}
            <div className="mt-4">
              <p className="mb-1.5 px-2.5 atlas-font text-[10px] font-black uppercase tracking-wider text-zinc-400">
                By Type
              </p>
              {resourceTypes.map((type) => {
                const count = catalogData.filter(
                  (i) => i.resourceType === type,
                ).length;
                const active =
                  selectedNav.type === "resourceType" &&
                  selectedNav.value === type;
                return (
                  <button
                    key={type}
                    onClick={() =>
                      selectNav({ type: "resourceType", value: type })
                    }
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 body-font text-xs transition-colors ${
                      active
                        ? "bg-[#EEF4FB] font-semibold text-[#406AAF]"
                        : "text-zinc-600 hover:bg-zinc-50"
                    }`}
                  >
                    <span>{type}</span>
                    <span className="text-zinc-400">{count}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* ── Right content panel ── */}
          <div className="min-w-0 flex-1 rounded-2xl border border-zinc-200/70 bg-white lg:h-184 lg:overflow-hidden lg:flex lg:flex-col">
            {/* Panel header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-5 py-3.5">
              <div>
                <h2 className="atlas-font text-sm font-black text-[#1A1020]">
                  {navLabel}
                </h2>
                <p className="body-font mt-0.5 text-[11px] text-zinc-400">
                  {isSearching
                    ? `${displayItems.length} result${displayItems.length !== 1 ? "s" : ""} for "${query}"`
                    : `${navFiltered.length} resource${navFiltered.length !== 1 ? "s" : ""}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search
                    size={12}
                    className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
                  />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search title or accession…"
                    className="w-52 rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pl-7 pr-7 body-font text-xs text-zinc-700 outline-none focus:border-[#406AAF]"
                  />
                  {query && (
                    <button
                      onClick={() => setQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                    >
                      <X size={11} />
                    </button>
                  )}
                </div>
                <button className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 body-font text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-50">
                  <FileSpreadsheet size={12} />
                  Import
                </button>
                <button className="inline-flex items-center gap-1 rounded-lg bg-[#1A1020] px-3 py-1.5 body-font text-xs font-semibold text-white">
                  <Plus size={12} />
                  Add Resource
                </button>
              </div>
            </div>

            {/* Panel body */}
            <div className="p-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
              {/* Flat search results */}
              {isSearching ? (
                <div className="overflow-hidden">
                  {displayItems.length === 0 ? (
                    <p className="bg-white py-10 text-center body-font text-xs text-zinc-400">
                      No resources match &ldquo;{query}&rdquo;
                    </p>
                  ) : (
                    displayItems.map((item) => (
                      <CatalogRow
                        key={item.id}
                        item={item}
                        onOpen={setActiveBook}
                      />
                    ))
                  )}
                </div>
              ) : selectedNav.type === "all" ? (
                /* Subject grid — default browse view */
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {subjectSummary.map((s) => (
                    <button
                      key={s.subject}
                      onClick={() =>
                        selectNav({ type: "subject", value: s.subject })
                      }
                      className="rounded-xl border border-zinc-100 bg-[#F8FAFD] p-4 text-left transition-colors hover:border-[#C0D4EF] hover:bg-[#EEF4FB]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="atlas-font text-sm font-black text-[#1A1020]">
                          {s.subject}
                        </p>
                        <ChevronRight
                          size={14}
                          className="mt-0.5 shrink-0 text-zinc-400"
                        />
                      </div>
                      <p className="body-font mt-1 text-xs text-zinc-500">
                        {s.count} title{s.count !== 1 ? "s" : ""}
                      </p>
                      <div className="mt-3 h-1.5 rounded-full bg-zinc-200">
                        <div
                          className="h-1.5 rounded-full bg-[#406AAF]"
                          style={{ width: `${s.pct}%` }}
                        />
                      </div>
                      <p className="body-font mt-1.5 text-[11px] text-zinc-400">
                        {s.pct}% copies available
                        {s.lowStock > 0 && (
                          <span className="ml-2 text-amber-600">
                            · {s.lowStock} low stock
                          </span>
                        )}
                      </p>
                    </button>
                  ))}
                </div>
              ) : (
                /* Grouped resource rows */
                <div className="space-y-5">
                  {groupedRows && groupedRows.length > 0 ? (
                    groupedRows.map(([groupKey, items]) => (
                      <div key={groupKey}>
                        <div className="mb-2 flex items-center gap-2">
                          <h3 className="atlas-font text-sm font-black text-[#1A1020]">
                            {groupKey}
                          </h3>
                          <span className="rounded-full bg-zinc-100 px-2 py-0.5 body-font text-[11px] text-zinc-500">
                            {items.length}
                          </span>
                        </div>
                        <div className="overflow-hidden rounded-xl border border-zinc-100">
                          {items.map((item) => (
                            <CatalogRow
                              key={item.id}
                              item={item}
                              onOpen={setActiveBook}
                            />
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="py-10 text-center body-font text-xs text-zinc-400">
                      No resources in this category.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
