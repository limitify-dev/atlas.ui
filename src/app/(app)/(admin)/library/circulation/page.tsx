"use client";

import { Suspense, useRef, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BellRing,
  CalendarClock,
  CheckCheck,
  CornerDownLeft,
  Plus,
  RefreshCw,
  Repeat,
  Search,
  X,
} from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import AcademicsStatusBadge from "@/components/admin/academics/shared/AcademicsStatusBadge";

type CirculationStatus =
  | "Issued"
  | "Overdue"
  | "Returned"
  | "Due Today"
  | "Lost Reported"
  | "Under Review"
  | "Replacement Required"
  | "Resolved";

type CirculationRow = {
  id: string;
  borrowerId: string;
  borrower: string;
  role: "Student" | "Teacher";
  classOrDept: string;
  title: string;
  issueDate: string;
  dueDate: string;
  renewals: number;
  status: CirculationStatus;
};

type HoldRow = {
  id: string;
  requester: string;
  classLevel: string;
  title: string;
  requestedOn: string;
  status: "Pending Pickup" | "Queued";
};

const circulationData: CirculationRow[] = [
  {
    id: "CIR-001",
    borrowerId: "STU-201",
    borrower: "Ariella Uwase",
    role: "Student",
    classOrDept: "S1",
    title: "Mathematics for Secondary One",
    issueDate: "2026-05-27",
    dueDate: "2026-06-03",
    renewals: 0,
    status: "Due Today",
  },
  {
    id: "CIR-002",
    borrowerId: "STU-510",
    borrower: "Diane Mukantwari",
    role: "Student",
    classOrDept: "S5 MCE",
    title: "Economics Case Studies",
    issueDate: "2026-05-16",
    dueDate: "2026-05-25",
    renewals: 1,
    status: "Overdue",
  },
  {
    id: "CIR-003",
    borrowerId: "TCH-002",
    borrower: "Samuel Ndayisenga",
    role: "Teacher",
    classOrDept: "Languages",
    title: "English Assessment Rubric Guide",
    issueDate: "2026-05-29",
    dueDate: "2026-06-10",
    renewals: 0,
    status: "Issued",
  },
  {
    id: "CIR-004",
    borrowerId: "STU-402",
    borrower: "Habimana Joel",
    role: "Student",
    classOrDept: "P4",
    title: "Reading for P4",
    issueDate: "2026-05-20",
    dueDate: "2026-05-30",
    renewals: 0,
    status: "Returned",
  },
  {
    id: "CIR-005",
    borrowerId: "STU-512",
    borrower: "Fatuma Niyonsaba",
    role: "Student",
    classOrDept: "S5 MCE",
    title: "General Paper Revision Pack",
    issueDate: "2026-05-18",
    dueDate: "2026-05-28",
    renewals: 2,
    status: "Overdue",
  },
  {
    id: "CIR-006",
    borrowerId: "STU-118",
    borrower: "Nadine Ishimwe",
    role: "Student",
    classOrDept: "S2",
    title: "Integrated Science Practical Workbook",
    issueDate: "2026-05-24",
    dueDate: "2026-06-02",
    renewals: 0,
    status: "Issued",
  },
  {
    id: "CIR-007",
    borrowerId: "STU-225",
    borrower: "Eric Nsengiyumva",
    role: "Student",
    classOrDept: "S3",
    title: "History of Africa Vol. 1",
    issueDate: "2026-05-12",
    dueDate: "2026-05-21",
    renewals: 1,
    status: "Overdue",
  },
  {
    id: "CIR-008",
    borrowerId: "TCH-006",
    borrower: "Clarisse Mukamana",
    role: "Teacher",
    classOrDept: "Sciences",
    title: "Chemistry for S5",
    issueDate: "2026-05-28",
    dueDate: "2026-06-08",
    renewals: 0,
    status: "Issued",
  },
  {
    id: "CIR-009",
    borrowerId: "STU-044",
    borrower: "Aime Tuyishime",
    role: "Student",
    classOrDept: "P6",
    title: "Peace & Values Education P6",
    issueDate: "2026-05-19",
    dueDate: "2026-05-30",
    renewals: 0,
    status: "Returned",
  },
  {
    id: "CIR-010",
    borrowerId: "STU-333",
    borrower: "Divine Uwingabire",
    role: "Student",
    classOrDept: "S1",
    title: "Civic Education S1",
    issueDate: "2026-05-27",
    dueDate: "2026-06-03",
    renewals: 0,
    status: "Due Today",
  },
  {
    id: "CIR-011",
    borrowerId: "TCH-013",
    borrower: "Pascal Habimana",
    role: "Teacher",
    classOrDept: "Mathematics",
    title: "Advanced Mathematics S5",
    issueDate: "2026-05-17",
    dueDate: "2026-05-27",
    renewals: 2,
    status: "Overdue",
  },
  {
    id: "CIR-012",
    borrowerId: "STU-270",
    borrower: "Gloria Mutoni",
    role: "Student",
    classOrDept: "S5 MCE",
    title: "General Paper Revision Pack",
    issueDate: "2026-05-25",
    dueDate: "2026-06-04",
    renewals: 0,
    status: "Issued",
  },
  {
    id: "CIR-013",
    borrowerId: "STU-177",
    borrower: "Kevin Mugisha",
    role: "Student",
    classOrDept: "P4",
    title: "Reading for P4",
    issueDate: "2026-05-18",
    dueDate: "2026-05-29",
    renewals: 0,
    status: "Returned",
  },
  {
    id: "CIR-014",
    borrowerId: "TCH-004",
    borrower: "Jean Claude Nshimiyimana",
    role: "Teacher",
    classOrDept: "Humanities",
    title: "Social Studies P3",
    issueDate: "2026-05-23",
    dueDate: "2026-06-01",
    renewals: 1,
    status: "Issued",
  },
  {
    id: "CIR-015",
    borrowerId: "STU-492",
    borrower: "Yvette Uwimana",
    role: "Student",
    classOrDept: "S4",
    title: "Human Geography S4",
    issueDate: "2026-05-13",
    dueDate: "2026-05-22",
    renewals: 1,
    status: "Overdue",
  },
  {
    id: "CIR-016",
    borrowerId: "STU-016",
    borrower: "Blaise Hakizimana",
    role: "Student",
    classOrDept: "P3",
    title: "Social Studies P3",
    issueDate: "2026-05-26",
    dueDate: "2026-06-03",
    renewals: 0,
    status: "Issued",
  },
  {
    id: "CIR-017",
    borrowerId: "STU-388",
    borrower: "Ange Ineza",
    role: "Student",
    classOrDept: "S2",
    title: "Physical Geography S2",
    issueDate: "2026-05-29",
    dueDate: "2026-06-03",
    renewals: 0,
    status: "Due Today",
  },
  {
    id: "CIR-018",
    borrowerId: "TCH-010",
    borrower: "Emile Rukundo",
    role: "Teacher",
    classOrDept: "Languages",
    title: "Oxford Student Dictionary",
    issueDate: "2026-05-10",
    dueDate: "2026-05-20",
    renewals: 0,
    status: "Overdue",
  },
  {
    id: "CIR-019",
    borrowerId: "STU-555",
    borrower: "Dorcas Nyirahabimana",
    role: "Student",
    classOrDept: "S6 MPC",
    title: "Physics Practical Manual",
    issueDate: "2026-05-27",
    dueDate: "2026-06-06",
    renewals: 0,
    status: "Issued",
  },
  {
    id: "CIR-020",
    borrowerId: "STU-047",
    borrower: "Meddy Nkurunziza",
    role: "Student",
    classOrDept: "P5",
    title: "Kinyarwanda Ireme P5",
    issueDate: "2026-05-11",
    dueDate: "2026-05-21",
    renewals: 1,
    status: "Returned",
  },
  {
    id: "CIR-021",
    borrowerId: "TCH-001",
    borrower: "Alice Mukarugwiza",
    role: "Teacher",
    classOrDept: "Religious Studies",
    title: "Religious & Moral Education S1",
    issueDate: "2026-05-15",
    dueDate: "2026-05-25",
    renewals: 0,
    status: "Overdue",
  },
  {
    id: "CIR-022",
    borrowerId: "STU-605",
    borrower: "Prince Ndayambaje",
    role: "Student",
    classOrDept: "S3",
    title: "French Intermédiaire S3",
    issueDate: "2026-05-28",
    dueDate: "2026-06-05",
    renewals: 0,
    status: "Issued",
  },
  {
    id: "CIR-023",
    borrowerId: "STU-074",
    borrower: "Olive Mukamugema",
    role: "Student",
    classOrDept: "P4",
    title: "English Reading for P4",
    issueDate: "2026-05-29",
    dueDate: "2026-06-03",
    renewals: 0,
    status: "Due Today",
  },
  {
    id: "CIR-024",
    borrowerId: "TCH-017",
    borrower: "Didier Niyibizi",
    role: "Teacher",
    classOrDept: "Geography",
    title: "Rwanda Atlas (Schools Edition)",
    issueDate: "2026-05-22",
    dueDate: "2026-06-02",
    renewals: 0,
    status: "Issued",
  },
  {
    id: "CIR-025",
    borrowerId: "STU-481",
    borrower: "Rita Iradukunda",
    role: "Student",
    classOrDept: "S1",
    title: "Mathematics Practice Workbook",
    issueDate: "2026-05-14",
    dueDate: "2026-05-23",
    renewals: 2,
    status: "Overdue",
  },
];

const holdQueue: HoldRow[] = [
  {
    id: "HLD-001",
    requester: "Class Teacher - S2 Blue",
    classLevel: "S2",
    title: "Integrated Science Practical Workbook",
    requestedOn: "2026-05-30",
    status: "Pending Pickup",
  },
  {
    id: "HLD-002",
    requester: "Jean Bosco",
    classLevel: "Sciences",
    title: "Physics Practical Manual",
    requestedOn: "2026-05-31",
    status: "Queued",
  },
  {
    id: "HLD-003",
    requester: "Class Teacher - P4",
    classLevel: "P4",
    title: "Reading for P4",
    requestedOn: "2026-05-29",
    status: "Pending Pickup",
  },
];

type MemberLookup = {
  id: string;
  name: string;
  role: "Student" | "Teacher";
  classOrDept: string;
};

const memberLookup: MemberLookup[] = [
  { id: "STU-201", name: "Ariella Uwase", role: "Student", classOrDept: "S1" },
  {
    id: "STU-510",
    name: "Diane Mukantwari",
    role: "Student",
    classOrDept: "S5 MCE",
  },
  {
    id: "TCH-002",
    name: "Samuel Ndayisenga",
    role: "Teacher",
    classOrDept: "Languages",
  },
  { id: "STU-402", name: "Habimana Joel", role: "Student", classOrDept: "P4" },
  {
    id: "STU-512",
    name: "Fatuma Niyonsaba",
    role: "Student",
    classOrDept: "S5 MCE",
  },
  { id: "STU-118", name: "Nadine Ishimwe", role: "Student", classOrDept: "S2" },
  {
    id: "STU-225",
    name: "Eric Nsengiyumva",
    role: "Student",
    classOrDept: "S3",
  },
  {
    id: "TCH-006",
    name: "Clarisse Mukamana",
    role: "Teacher",
    classOrDept: "Sciences",
  },
  { id: "STU-044", name: "Aime Tuyishime", role: "Student", classOrDept: "P6" },
  {
    id: "STU-333",
    name: "Divine Uwingabire",
    role: "Student",
    classOrDept: "S1",
  },
  {
    id: "TCH-013",
    name: "Pascal Habimana",
    role: "Teacher",
    classOrDept: "Mathematics",
  },
  {
    id: "STU-270",
    name: "Gloria Mutoni",
    role: "Student",
    classOrDept: "S5 MCE",
  },
  { id: "STU-177", name: "Kevin Mugisha", role: "Student", classOrDept: "P4" },
  {
    id: "TCH-004",
    name: "Jean Claude Nshimiyimana",
    role: "Teacher",
    classOrDept: "Humanities",
  },
  { id: "STU-492", name: "Yvette Uwimana", role: "Student", classOrDept: "S4" },
  {
    id: "STU-016",
    name: "Blaise Hakizimana",
    role: "Student",
    classOrDept: "P3",
  },
  { id: "STU-388", name: "Ange Ineza", role: "Student", classOrDept: "S2" },
  {
    id: "TCH-010",
    name: "Emile Rukundo",
    role: "Teacher",
    classOrDept: "Languages",
  },
  {
    id: "STU-555",
    name: "Dorcas Nyirahabimana",
    role: "Student",
    classOrDept: "S6 MPC",
  },
  {
    id: "STU-047",
    name: "Meddy Nkurunziza",
    role: "Student",
    classOrDept: "P5",
  },
  {
    id: "TCH-001",
    name: "Alice Mukarugwiza",
    role: "Teacher",
    classOrDept: "Religious Studies",
  },
  {
    id: "STU-605",
    name: "Prince Ndayambaje",
    role: "Student",
    classOrDept: "S3",
  },
  {
    id: "STU-074",
    name: "Olive Mukamugema",
    role: "Student",
    classOrDept: "P4",
  },
  {
    id: "TCH-017",
    name: "Didier Niyibizi",
    role: "Teacher",
    classOrDept: "Geography",
  },
  {
    id: "STU-481",
    name: "Rita Iradukunda",
    role: "Student",
    classOrDept: "S1",
  },
  {
    id: "STU-101",
    name: "Jean Paul Habimana",
    role: "Student",
    classOrDept: "P1",
  },
  {
    id: "STU-102",
    name: "Marie Claire Uwimana",
    role: "Student",
    classOrDept: "P2",
  },
  {
    id: "STU-103",
    name: "Christophe Ndayisaba",
    role: "Student",
    classOrDept: "P3",
  },
  {
    id: "STU-204",
    name: "Gisele Nzayisenga",
    role: "Student",
    classOrDept: "S1",
  },
  {
    id: "STU-305",
    name: "Thierry Havugimana",
    role: "Student",
    classOrDept: "S4",
  },
  {
    id: "TCH-003",
    name: "Beatrice Mukamana",
    role: "Teacher",
    classOrDept: "Mathematics",
  },
  {
    id: "TCH-005",
    name: "Joseph Nzeyimana",
    role: "Teacher",
    classOrDept: "Sciences",
  },
  {
    id: "TCH-008",
    name: "Solange Ingabire",
    role: "Teacher",
    classOrDept: "Languages",
  },
  {
    id: "TCH-011",
    name: "Gerard Bizimana",
    role: "Teacher",
    classOrDept: "History",
  },
];

type BookLookup = {
  title: string;
  subject: string;
  level: string;
};

const bookLookup: BookLookup[] = [
  {
    title: "Mathematics for Secondary One",
    subject: "Mathematics",
    level: "S1",
  },
  {
    title: "Mathematics Practice Workbook",
    subject: "Mathematics",
    level: "S1",
  },
  { title: "Advanced Mathematics S5", subject: "Mathematics", level: "S5" },
  { title: "Mathematics for P6", subject: "Mathematics", level: "P6" },
  {
    title: "English Assessment Rubric Guide",
    subject: "Languages",
    level: "All",
  },
  { title: "English Reading for P4", subject: "Languages", level: "P4" },
  { title: "Oxford Student Dictionary", subject: "Languages", level: "All" },
  { title: "French Intermédiaire S3", subject: "Languages", level: "S3" },
  { title: "Kinyarwanda Ireme P5", subject: "Languages", level: "P5" },
  { title: "Kinyarwanda Amateka P3", subject: "Languages", level: "P3" },
  { title: "Reading for P4", subject: "Languages", level: "P4" },
  {
    title: "Integrated Science Practical Workbook",
    subject: "Sciences",
    level: "S2",
  },
  { title: "Chemistry for S5", subject: "Sciences", level: "S5" },
  { title: "Physics Practical Manual", subject: "Sciences", level: "S6" },
  { title: "Biology for S4", subject: "Sciences", level: "S4" },
  { title: "Science for P5", subject: "Sciences", level: "P5" },
  { title: "Economics Case Studies", subject: "Humanities", level: "S5" },
  { title: "History of Africa Vol. 1", subject: "Humanities", level: "S3" },
  { title: "Human Geography S4", subject: "Humanities", level: "S4" },
  { title: "Physical Geography S2", subject: "Humanities", level: "S2" },
  { title: "Social Studies P3", subject: "Humanities", level: "P3" },
  {
    title: "Rwanda Atlas (Schools Edition)",
    subject: "Humanities",
    level: "All",
  },
  { title: "Civic Education S1", subject: "Humanities", level: "S1" },
  {
    title: "General Paper Revision Pack",
    subject: "General Paper",
    level: "S5–S6",
  },
  {
    title: "Peace & Values Education P6",
    subject: "Values Education",
    level: "P6",
  },
  {
    title: "Religious & Moral Education S1",
    subject: "Religious Studies",
    level: "S1",
  },
  { title: "Computer Studies S3", subject: "ICT", level: "S3" },
  {
    title: "Entrepreneurship for S4",
    subject: "Entrepreneurship",
    level: "S4",
  },
  { title: "Agriculture for S1", subject: "Agriculture", level: "S1" },
  { title: "Home Economics P5", subject: "Home Economics", level: "P5" },
];

type LedgerStatus = CirculationStatus | "Pending Pickup" | "Queued";
type LedgerRow = {
  id: string;
  borrowerId: string;
  borrower: string;
  role: "Student" | "Teacher";
  classOrDept: string;
  title: string;
  issueDate: string;
  dueDate: string;
  renewals: number;
  status: LedgerStatus;
};
type ConfirmDialogState = {
  open: boolean;
  action: "return" | "renew" | null;
  rowId: string | null;
};

function ledgerTone(status: LedgerStatus) {
  if (status === "Returned" || status === "Resolved") return "success" as const;
  if (status === "Issued" || status === "Queued") return "primary" as const;
  if (status === "Under Review") return "neutral" as const;
  if (status === "Due Today" || status === "Pending Pickup")
    return "warning" as const;
  return "danger" as const;
}

function LibraryCirculationContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const initialMemberId = searchParams.get("memberId") ?? "";
  const initialMemberType = searchParams.get("memberType");

  const initialRoleFilter: "All" | "Student" | "Teacher" =
    initialMemberType === "student"
      ? "Student"
      : initialMemberType === "teacher"
        ? "Teacher"
        : "All";

  const [viewMode, setViewMode] = useState<"ledger" | "class" | "cases">(
    "ledger",
  );
  const [schoolSection, setSchoolSection] = useState<"Primary" | "Secondary">(
    "Primary",
  );
  const selectedMemberId = searchParams.get("memberId") ?? "";
  const [query, setQuery] = useState(initialMemberId);
  const [statusFilter, setStatusFilter] = useState<"All" | LedgerStatus>("All");
  const [roleFilter, setRoleFilter] = useState<"All" | "Student" | "Teacher">(
    initialRoleFilter,
  );
  const [classFilter, setClassFilter] = useState<"All" | string>("All");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [rows, setRows] = useState<CirculationRow[]>(circulationData);
  const [selectedCaseIds, setSelectedCaseIds] = useState<string[]>([]);
  const [casesPage, setCasesPage] = useState(1);
  const casesPageSize = 10;
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>({
    open: false,
    action: null,
    rowId: null,
  });

  // ── Issue Book form ──
  const cirCounter = useRef(25);
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [borrowerInput, setBorrowerInput] = useState("");
  const [selectedMember, setSelectedMember] = useState<MemberLookup | null>(
    null,
  );
  const [borrowerDropdownOpen, setBorrowerDropdownOpen] = useState(false);
  const [bookInput, setBookInput] = useState("");
  const [selectedBook, setSelectedBook] = useState<BookLookup | null>(null);
  const [bookDropdown, setBookDropdown] = useState(false);
  const [issueDue, setIssueDue] = useState("");

  const borrowerSuggestions = useMemo(() => {
    const q = borrowerInput.trim().toLowerCase();
    if (!q || selectedMember) return [];
    return memberLookup
      .filter(
        (m) =>
          m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [borrowerInput, selectedMember]);

  const bookSuggestions = useMemo(() => {
    const q = bookInput.trim().toLowerCase();
    if (!q || selectedBook) return [];
    return bookLookup
      .filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.subject.toLowerCase().includes(q) ||
          b.level.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [bookInput, selectedBook]);

  const issueBook = () => {
    if (!borrowerInput.trim() || !bookInput.trim()) return;
    const member = selectedMember;
    const role: CirculationRow["role"] = member
      ? member.role
      : borrowerInput.trim().toUpperCase().startsWith("TCH")
        ? "Teacher"
        : "Student";
    const next: CirculationRow = {
      id: `CIR-${String(++cirCounter.current).padStart(3, "0")}`,
      borrowerId: member ? member.id : borrowerInput.trim().toUpperCase(),
      borrower: member ? member.name : borrowerInput.trim(),
      role,
      classOrDept: member ? member.classOrDept : "—",
      title: selectedBook ? selectedBook.title : bookInput.trim(),
      issueDate: "2026-04-28",
      dueDate: issueDue || "2026-05-05",
      renewals: 0,
      status: "Issued",
    };
    setRows((prev) => [next, ...prev]);
    setBorrowerInput("");
    setSelectedMember(null);
    setBookInput("");
    setSelectedBook(null);
    setIssueDue("");
    setShowIssueForm(false);
  };

  const returnBook = (id: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: "Returned" } : r)),
    );
  };

  const renewBook = (id: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id || r.renewals >= 2) return r;
        const parts = r.dueDate.split("-");
        const d = new Date(
          Number(parts[0]),
          Number(parts[1]) - 1,
          Number(parts[2]),
        );
        d.setDate(d.getDate() + 7);
        const newDue = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        return {
          ...r,
          dueDate: newDue,
          renewals: r.renewals + 1,
          status: "Issued",
        };
      }),
    );
  };
  const openConfirmDialog = (action: "return" | "renew", rowId: string) => {
    setConfirmDialog({ open: true, action, rowId });
  };
  const closeConfirmDialog = () => {
    setConfirmDialog({ open: false, action: null, rowId: null });
  };
  const confirmDialogAction = () => {
    if (!confirmDialog.rowId || !confirmDialog.action) return;
    if (confirmDialog.action === "return") returnBook(confirmDialog.rowId);
    if (confirmDialog.action === "renew") renewBook(confirmDialog.rowId);
    closeConfirmDialog();
  };

  const ledgerData = useMemo<LedgerRow[]>(
    () => [
      ...rows,
      ...holdQueue.map((hold, index) => {
        const role: LedgerRow["role"] = hold.requester
          .toLowerCase()
          .includes("teacher")
          ? "Teacher"
          : "Student";
        return {
          id: hold.id,
          borrowerId: `HLD-${String(index + 1).padStart(3, "0")}`,
          borrower: hold.requester,
          role,
          classOrDept: hold.classLevel,
          title: hold.title,
          issueDate: hold.requestedOn,
          dueDate: "—",
          renewals: 0,
          status: hold.status,
        };
      }),
    ],
    [rows],
  );

  const studentClasses = useMemo(
    () =>
      [
        ...new Set(
          ledgerData
            .filter((row) => row.role === "Student")
            .map((row) => row.classOrDept),
        ),
      ].sort(),
    [ledgerData],
  );

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ledgerData.filter((row) => {
      const matchesSelectedMember =
        !selectedMemberId || row.borrowerId === selectedMemberId;
      const matchesQuery =
        q.length === 0 ||
        row.borrower.toLowerCase().includes(q) ||
        row.title.toLowerCase().includes(q) ||
        row.borrowerId.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "All" || row.status === statusFilter;
      const matchesRole = roleFilter === "All" || row.role === roleFilter;
      const matchesClass =
        selectedMemberId ||
        classFilter === "All" ||
        (roleFilter === "Teacher" ? true : row.classOrDept === classFilter);
      return (
        matchesSelectedMember &&
        matchesQuery &&
        matchesStatus &&
        matchesRole &&
        matchesClass
      );
    });
  }, [
    query,
    statusFilter,
    roleFilter,
    classFilter,
    ledgerData,
    selectedMemberId,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, currentPage]);
  const totals = {
    issued: rows.filter((r) => r.status === "Issued").length,
    dueToday: rows.filter((r) => r.status === "Due Today").length,
    overdue: rows.filter(
      (r) =>
        r.status === "Overdue" ||
        r.status === "Lost Reported" ||
        r.status === "Under Review" ||
        r.status === "Replacement Required",
    ).length,
    returnedToday: rows.filter(
      (r) => r.status === "Returned" || r.status === "Resolved",
    ).length,
  };

  const classRows = useMemo(() => {
    const studentsOnly = ledgerData.filter((row) => row.role === "Student");
    const grouped = new Map<
      string,
      {
        className: string;
        total: number;
        issued: number;
        dueToday: number;
        overdue: number;
        queued: number;
        pendingPickup: number;
        returned: number;
      }
    >();
    studentsOnly.forEach((row) => {
      const current = grouped.get(row.classOrDept) ?? {
        className: row.classOrDept,
        total: 0,
        issued: 0,
        dueToday: 0,
        overdue: 0,
        queued: 0,
        pendingPickup: 0,
        returned: 0,
      };
      current.total += 1;
      if (row.status === "Issued") current.issued += 1;
      if (row.status === "Due Today") current.dueToday += 1;
      if (row.status === "Overdue") current.overdue += 1;
      if (row.status === "Queued") current.queued += 1;
      if (row.status === "Pending Pickup") current.pendingPickup += 1;
      if (row.status === "Returned") current.returned += 1;
      grouped.set(row.classOrDept, current);
    });
    return [...grouped.values()].sort((a, b) =>
      a.className.localeCompare(b.className),
    );
  }, [ledgerData]);

  const sectionClassRows = useMemo(() => {
    return classRows.filter((row) => {
      const code = row.className.toUpperCase().trim();
      const isPrimary = code.startsWith("P");
      const isSecondary = code.startsWith("S");
      return schoolSection === "Primary" ? isPrimary : isSecondary;
    });
  }, [classRows, schoolSection]);

  const missingBookCases = useMemo(
    () =>
      rows.filter((row) =>
        [
          "Overdue",
          "Lost Reported",
          "Under Review",
          "Replacement Required",
          "Resolved",
        ].includes(row.status),
      ),
    [rows],
  );
  const studentMissingCases = useMemo(
    () => missingBookCases.filter((row) => row.role === "Student"),
    [missingBookCases],
  );
  const casesTotalPages = Math.max(
    1,
    Math.ceil(studentMissingCases.length / casesPageSize),
  );
  const currentCasesPage = Math.min(casesPage, casesTotalPages);
  const pagedStudentMissingCases = useMemo(() => {
    const start = (currentCasesPage - 1) * casesPageSize;
    return studentMissingCases.slice(start, start + casesPageSize);
  }, [studentMissingCases, currentCasesPage, casesPageSize]);

  const allCasesSelected =
    missingBookCases.length > 0 &&
    selectedCaseIds.length === missingBookCases.length;

  const toggleCaseSelection = (id: string) => {
    setSelectedCaseIds((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id],
    );
  };
  const toggleSelectAllCases = () => {
    setSelectedCaseIds((prev) =>
      prev.length === missingBookCases.length
        ? []
        : missingBookCases.map((row) => row.id),
    );
  };
  const bulkUpdateCases = (status: CirculationStatus) => {
    if (selectedCaseIds.length === 0) return;
    setRows((prev) =>
      prev.map((row) =>
        selectedCaseIds.includes(row.id) ? { ...row, status } : row,
      ),
    );
  };

  return (
    <div className="space-y-5">
      <section>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">
          Circulation
        </h1>
        <p className="mt-2 body-font text-sm text-zinc-500">
          Manage issue/return transactions, pending pickup, queue, renewals, and
          overdue follow-ups.
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Currently Issued",
            value: totals.issued,
            note: "Active circulation",
            icon: Repeat,
          },
          {
            label: "Due Today",
            value: totals.dueToday,
            note: "Prioritize reminders",
            icon: CalendarClock,
          },
          {
            label: "Overdue",
            value: totals.overdue,
            note: "Escalation required",
            icon: BellRing,
          },
          {
            label: "Returned",
            value: totals.returnedToday,
            note: "Processed today",
            icon: CheckCheck,
          },
        ].map((item) => (
          <SketchCard key={item.label} className="rounded-xl bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="body-font text-xs text-zinc-400">{item.label}</p>
              <item.icon size={14} className="text-[#406AAF]" />
            </div>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
              {item.value}
            </p>
            <p className="body-font mt-1 text-xs text-zinc-500">{item.note}</p>
          </SketchCard>
        ))}
      </section>

      <section>
        <SketchCard className=" bg-white p-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="atlas-font text-sm font-black text-[#1A1020]">
                Circulation Ledger
              </h2>
              <p className="body-font mt-1 text-xs text-zinc-500">
                Track issue/return, pending pickup, queued, and overdue status
                in one place.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowIssueForm((v) => !v)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#406AAF] px-3 py-2 body-font text-xs font-semibold text-white hover:bg-[#2f578f] transition-colors"
            >
              <Plus size={13} />
              Issue Book
            </button>
          </div>

          {showIssueForm ? (
            <div className="mt-4 rounded-xl border border-zinc-200 bg-[#F8FAFD] p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="atlas-font text-xs font-black text-[#1A1020]">
                  Issue a Book
                </p>
                <button
                  type="button"
                  onClick={() => setShowIssueForm(false)}
                  className="text-zinc-400 hover:text-zinc-700 transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <span className="body-font text-[11px] text-zinc-500">
                    Borrower
                  </span>
                  <div className="relative">
                    <input
                      value={borrowerInput}
                      onChange={(e) => {
                        setBorrowerInput(e.target.value);
                        setSelectedMember(null);
                        setBorrowerDropdownOpen(true);
                      }}
                      onFocus={() => {
                        if (borrowerInput.trim()) setBorrowerDropdownOpen(true);
                      }}
                      onBlur={() =>
                        setTimeout(() => setBorrowerDropdownOpen(false), 150)
                      }
                      placeholder="Search by name or ID…"
                      className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700 outline-none focus:border-[#406AAF]"
                    />
                    {selectedMember ? (
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => {
                          setSelectedMember(null);
                          setBorrowerInput("");
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 transition-colors hover:text-zinc-700"
                      >
                        <X size={12} />
                      </button>
                    ) : null}
                    {borrowerDropdownOpen && borrowerSuggestions.length > 0 ? (
                      <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg">
                        {borrowerSuggestions.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onMouseDown={() => {
                              setSelectedMember(m);
                              setBorrowerInput(m.name);
                              setBorrowerDropdownOpen(false);
                            }}
                            className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-zinc-50"
                          >
                            <div>
                              <p className="body-font text-xs font-semibold text-[#1A1020]">
                                {m.name}
                              </p>
                              <p className="body-font text-[11px] text-zinc-400">
                                {m.id} · {m.classOrDept}
                              </p>
                            </div>
                            <span
                              className={`body-font shrink-0 text-[11px] font-semibold ${m.role === "Teacher" ? "text-purple-600" : "text-[#406AAF]"}`}
                            >
                              {m.role}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="body-font text-[11px] text-zinc-500">
                    Book
                  </span>
                  <div className="relative">
                    <input
                      value={bookInput}
                      onChange={(e) => {
                        setBookInput(e.target.value);
                        setSelectedBook(null);
                        setBookDropdown(true);
                      }}
                      onFocus={() => {
                        if (bookInput.trim()) setBookDropdown(true);
                      }}
                      onBlur={() =>
                        setTimeout(() => setBookDropdown(false), 150)
                      }
                      placeholder="Search by title or subject…"
                      className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700 outline-none focus:border-[#406AAF]"
                    />
                    {selectedBook ? (
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => {
                          setSelectedBook(null);
                          setBookInput("");
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 transition-colors hover:text-zinc-700"
                      >
                        <X size={12} />
                      </button>
                    ) : null}
                    {bookDropdown && bookSuggestions.length > 0 ? (
                      <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg">
                        {bookSuggestions.map((b) => (
                          <button
                            key={b.title}
                            type="button"
                            onMouseDown={() => {
                              setSelectedBook(b);
                              setBookInput(b.title);
                              setBookDropdown(false);
                            }}
                            className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-zinc-50"
                          >
                            <p className="body-font text-xs font-semibold text-[#1A1020]">
                              {b.title}
                            </p>
                            <span className="body-font shrink-0 text-[11px] text-zinc-400">
                              {b.subject} · {b.level}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
                <label className="space-y-1">
                  <span className="body-font text-[11px] text-zinc-500">
                    Due Date
                  </span>
                  <input
                    type="date"
                    value={issueDue}
                    onChange={(e) => setIssueDue(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700 outline-none focus:border-[#406AAF]"
                  />
                </label>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={issueBook}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#406AAF] px-3 py-2 body-font text-xs font-semibold text-white hover:bg-[#2f578f] transition-colors"
                >
                  <CornerDownLeft size={12} />
                  Confirm Issue
                </button>
                <button
                  type="button"
                  onClick={() => setShowIssueForm(false)}
                  className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : null}

          <div className="mt-3 border-b border-zinc-200">
            <button
              type="button"
              onClick={() => setViewMode("ledger")}
              className={`-mb-px border-b-2 px-1 pb-2.5 pt-1 body-font text-xs font-semibold transition-colors ${
                viewMode === "ledger"
                  ? "border-[#406AAF] text-[#406AAF]"
                  : "border-transparent text-zinc-500 hover:text-[#406AAF]"
              }`}
            >
              Ledger View
            </button>
            <button
              type="button"
              onClick={() => setViewMode("class")}
              className={`-mb-px ml-6 border-b-2 px-1 pb-2.5 pt-1 body-font text-xs font-semibold transition-colors ${
                viewMode === "class"
                  ? "border-[#406AAF] text-[#406AAF]"
                  : "border-transparent text-zinc-500 hover:text-[#406AAF]"
              }`}
            >
              Per Class View
            </button>
            <button
              type="button"
              onClick={() => setViewMode("cases")}
              className={`-mb-px ml-6 border-b-2 px-1 pb-2.5 pt-1 body-font text-xs font-semibold transition-colors ${
                viewMode === "cases"
                  ? "border-[#406AAF] text-[#406AAF]"
                  : "border-transparent text-zinc-500 hover:text-[#406AAF]"
              }`}
            >
              Overdue/Missing Cases
            </button>
          </div>

          {viewMode === "ledger" ? (
            <div className="space-y-2 border-b border-zinc-100 bg-[#F8FAFD] p-3">
              <div className="flex items-center justify-between">
                <p className="body-font text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                  Filters
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setRoleFilter("All");
                    setClassFilter("All");
                    setStatusFilter("All");
                    setPage(1);
                    router.replace(pathname);
                  }}
                  className="body-font text-[11px] font-semibold text-[#406AAF] hover:text-[#2f578f] cursor-pointer transition-colors"
                >
                  Clear Filters
                </button>
              </div>

              <div className="grid gap-2 md:grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr]">
                <label className="space-y-1">
                  <span className="body-font text-[11px] text-zinc-500">
                    Search
                  </span>
                  <div className="relative">
                    <Search
                      size={13}
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
                    />
                    <input
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Borrower, title, or ID"
                      className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-8 pr-3 body-font text-xs text-zinc-700 outline-none focus:border-[#406AAF]"
                    />
                  </div>
                </label>

                <label className="space-y-1">
                  <span className="body-font text-[11px] text-zinc-500">
                    Borrower Type
                  </span>
                  <select
                    value={roleFilter}
                    onChange={(e) => {
                      const nextRole = e.target.value as
                        | "All"
                        | "Student"
                        | "Teacher";
                      setRoleFilter(nextRole);
                      if (nextRole === "Teacher") setClassFilter("All");
                      setPage(1);
                    }}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700"
                  >
                    <option value="All">All Borrowers</option>
                    <option value="Student">Students</option>
                    <option value="Teacher">Teachers</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="body-font text-[11px] text-zinc-500">
                    Class
                  </span>
                  <select
                    value={classFilter}
                    onChange={(e) => {
                      setClassFilter(e.target.value);
                      setPage(1);
                    }}
                    disabled={roleFilter === "Teacher"}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400"
                  >
                    <option value="All">All Classes</option>
                    {studentClasses.map((className) => (
                      <option key={className} value={className}>
                        {className}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="body-font text-[11px] text-zinc-500">
                    Status
                  </span>
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value as "All" | LedgerStatus);
                      setPage(1);
                    }}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700"
                  >
                    <option value="All">All Status</option>
                    <option value="Issued">Issued</option>
                    <option value="Due Today">Due Today</option>
                    <option value="Overdue">Overdue</option>
                    <option value="Lost Reported">Lost Reported</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Replacement Required">
                      Replacement Required
                    </option>
                    <option value="Resolved">Resolved</option>
                    <option value="Returned">Returned</option>
                    <option value="Pending Pickup">Pending Pickup</option>
                    <option value="Queued">Queued</option>
                  </select>
                </label>
              </div>
            </div>
          ) : null}

          {viewMode === "ledger" ? (
            <>
              <div className="overflow-x-auto border border-zinc-100 rounded-lg">
                <table className="w-full min-w-280 body-font text-xs">
                  <thead>
                    <tr className="text-left text-zinc-400">
                      {[
                        "Borrower",
                        "Class/Dept",
                        "Book",
                        "Issue Date",
                        "Due Date",
                        "Renewals",
                        "Status",
                        "Actions",
                      ].map((head) => (
                        <th key={head} className="px-4 py-3 font-medium">
                          {head}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pagedRows.map((row) => (
                      <tr
                        key={row.id}
                        className="border-t border-zinc-100 text-[#1A1020]"
                      >
                        <td className="px-4 py-3">
                          <p className="font-semibold">{row.borrower}</p>
                          <p className="text-[11px] text-zinc-500">
                            {row.borrowerId}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-zinc-600">
                          {row.classOrDept}
                        </td>
                        <td className="px-4 py-3 text-zinc-600">{row.title}</td>
                        <td className="px-4 py-3 text-zinc-600">
                          {row.issueDate}
                        </td>
                        <td className="px-4 py-3 text-zinc-600">
                          {row.dueDate}
                        </td>
                        <td className="px-4 py-3 text-zinc-600">
                          {row.renewals}
                        </td>
                        <td className="px-4 py-3">
                          <AcademicsStatusBadge tone={ledgerTone(row.status)}>
                            {row.status}
                          </AcademicsStatusBadge>
                        </td>
                        <td className="px-4 py-3">
                          {row.status === "Issued" ||
                          row.status === "Due Today" ||
                          row.status === "Overdue" ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  openConfirmDialog("return", row.id)
                                }
                                title="Mark as returned"
                                className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 body-font text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                              >
                                <CornerDownLeft size={11} />
                                Return
                              </button>
                              {row.renewals < 2 ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    openConfirmDialog("renew", row.id)
                                  }
                                  title="Renew for 7 more days"
                                  className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 body-font text-[11px] font-semibold text-zinc-600 hover:bg-zinc-100 transition-colors"
                                >
                                  <RefreshCw size={11} />
                                  Renew
                                </button>
                              ) : (
                                <span className="body-font text-[11px] text-zinc-400">
                                  Max renewals
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="body-font text-[11px] text-zinc-300">
                              —
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {pagedRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="px-4 py-8 text-center text-zinc-400"
                        >
                          No circulation records for this filter.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between px-1 pt-3">
                <p className="body-font text-xs text-zinc-500">
                  Showing{" "}
                  {pagedRows.length === 0
                    ? 0
                    : (currentPage - 1) * pageSize + 1}
                  -{Math.min(currentPage * pageSize, filteredRows.length)} of{" "}
                  {filteredRows.length}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="rounded-md border border-zinc-200 px-2.5 py-1 body-font text-xs text-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="body-font text-xs text-zinc-500">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPage((prev) => Math.min(totalPages, prev + 1))
                    }
                    disabled={currentPage === totalPages}
                    className="rounded-md border border-zinc-200 px-2.5 py-1 body-font text-xs text-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          ) : viewMode === "class" ? (
            <div className="space-y-3 p-3">
              <div className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 p-1">
                <button
                  type="button"
                  onClick={() => setSchoolSection("Primary")}
                  className={`rounded-md px-3 py-1 body-font text-xs font-semibold ${
                    schoolSection === "Primary"
                      ? "bg-white text-[#406AAF] shadow-sm"
                      : "text-zinc-500 hover:text-zinc-700"
                  }`}
                >
                  Primary School
                </button>
                <button
                  type="button"
                  onClick={() => setSchoolSection("Secondary")}
                  className={`rounded-md px-3 py-1 body-font text-xs font-semibold ${
                    schoolSection === "Secondary"
                      ? "bg-white text-[#406AAF] shadow-sm"
                      : "text-zinc-500 hover:text-zinc-700"
                  }`}
                >
                  Secondary School
                </button>
              </div>

              <div className="overflow-x-auto rounded-lg border border-zinc-100">
                <table className="w-full min-w-220 body-font text-xs">
                  <thead>
                    <tr className="text-left text-zinc-400">
                      {[
                        "Class",
                        "Total",
                        "Issued",
                        "Due Today",
                        "Overdue",
                        "Queued",
                        "Pending Pickup",
                        "Returned",
                      ].map((head) => (
                        <th key={head} className="px-4 py-3 font-medium">
                          {head}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sectionClassRows.map((row) => (
                      <tr
                        key={row.className}
                        onClick={() => {
                          setRoleFilter("Student");
                          setClassFilter(row.className);
                          setViewMode("ledger");
                        }}
                        className="cursor-pointer border-t border-zinc-100 text-[#1A1020] transition-colors hover:bg-zinc-50"
                      >
                        <td className="px-4 py-3 font-semibold">
                          {row.className}
                        </td>
                        <td className="px-4 py-3">{row.total}</td>
                        <td className="px-4 py-3">{row.issued}</td>
                        <td className="px-4 py-3">{row.dueToday}</td>
                        <td className="px-4 py-3">{row.overdue}</td>
                        <td className="px-4 py-3">{row.queued}</td>
                        <td className="px-4 py-3">{row.pendingPickup}</td>
                        <td className="px-4 py-3">{row.returned}</td>
                      </tr>
                    ))}
                    {sectionClassRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="px-4 py-8 text-center text-zinc-400"
                        >
                          No {schoolSection.toLowerCase()} class circulation
                          records.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-3 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-100 bg-zinc-50 px-3 py-2">
                <label className="inline-flex items-center gap-2 body-font text-xs text-zinc-700">
                  <input
                    type="checkbox"
                    checked={allCasesSelected}
                    onChange={toggleSelectAllCases}
                    className="h-3.5 w-3.5 rounded border-zinc-300 text-[#406AAF] focus:ring-[#406AAF]"
                  />
                  Select all cases
                </label>
                {selectedCaseIds.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="body-font text-[11px] text-zinc-500">
                      {selectedCaseIds.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={() => bulkUpdateCases("Under Review")}
                      className="rounded-md border border-zinc-200 px-2.5 py-1 text-[11px] font-semibold text-zinc-700"
                    >
                      Mark Under Review
                    </button>
                    <button
                      type="button"
                      onClick={() => bulkUpdateCases("Replacement Required")}
                      className="rounded-md border border-amber-200 px-2.5 py-1 text-[11px] font-semibold text-amber-700"
                    >
                      Require Replacement
                    </button>
                    <button
                      type="button"
                      onClick={() => bulkUpdateCases("Resolved")}
                      className="rounded-md border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"
                    >
                      Resolve Selected
                    </button>
                  </div>
                ) : null}
              </div>

              <div className="overflow-x-auto rounded-lg border border-zinc-100">
                <table className="w-full min-w-280 body-font text-xs">
                  <thead>
                    <tr className="text-left text-zinc-400">
                      {[
                        "",
                        "Student",
                        "Student ID",
                        "Class",
                        "Book",
                        "Issue Date",
                        "Due Date",
                        "Status",
                      ].map((head, idx) => (
                        <th
                          key={`${head}-${idx}`}
                          className="px-4 py-3 font-medium"
                        >
                          {head}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pagedStudentMissingCases.map((row) => (
                      <tr
                        key={`case-${row.id}`}
                        className="border-t border-zinc-100 text-[#1A1020]"
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedCaseIds.includes(row.id)}
                            onChange={() => toggleCaseSelection(row.id)}
                            className="h-3.5 w-3.5 rounded border-zinc-300 text-[#406AAF] focus:ring-[#406AAF]"
                          />
                        </td>
                        <td className="px-4 py-3 font-semibold">
                          {row.borrower}
                        </td>
                        <td className="px-4 py-3 text-zinc-600">
                          {row.borrowerId}
                        </td>
                        <td className="px-4 py-3 text-zinc-600">
                          {row.classOrDept}
                        </td>
                        <td className="px-4 py-3 text-zinc-600">{row.title}</td>
                        <td className="px-4 py-3 text-zinc-600">
                          {row.issueDate}
                        </td>
                        <td className="px-4 py-3 text-zinc-600">
                          {row.dueDate}
                        </td>
                        <td className="px-4 py-3">
                          <AcademicsStatusBadge tone={ledgerTone(row.status)}>
                            {row.status}
                          </AcademicsStatusBadge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between px-1 pt-2">
                <p className="body-font text-xs text-zinc-500">
                  Showing{" "}
                  {pagedStudentMissingCases.length === 0
                    ? 0
                    : (currentCasesPage - 1) * casesPageSize + 1}
                  -
                  {Math.min(
                    currentCasesPage * casesPageSize,
                    studentMissingCases.length,
                  )}{" "}
                  of {studentMissingCases.length}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCasesPage((prev) => Math.max(1, prev - 1))
                    }
                    disabled={currentCasesPage === 1}
                    className="rounded-md border border-zinc-200 px-2.5 py-1 body-font text-xs text-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="body-font text-xs text-zinc-500">
                    Page {currentCasesPage} of {casesTotalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCasesPage((prev) =>
                        Math.min(casesTotalPages, prev + 1),
                      )
                    }
                    disabled={currentCasesPage === casesTotalPages}
                    className="rounded-md border border-zinc-200 px-2.5 py-1 body-font text-xs text-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </SketchCard>
      </section>

      {confirmDialog.open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-4 shadow-xl">
            <h3 className="atlas-font text-base font-black text-[#1A1020]">
              {confirmDialog.action === "return"
                ? "Confirm Return"
                : "Confirm Renewal"}
            </h3>
            <p className="mt-2 body-font text-sm text-zinc-600">
              {confirmDialog.action === "return"
                ? "This will mark the selected book as returned."
                : "This will extend the due date by 7 days for the selected book."}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeConfirmDialog}
                className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDialogAction}
                className={`rounded-lg px-3 py-1.5 body-font text-xs font-semibold text-white ${
                  confirmDialog.action === "return"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-[#406AAF] hover:bg-[#2f578f]"
                }`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function LibraryCirculationPage() {
  return (
    <Suspense fallback={<div className="space-y-5" />}>
      <LibraryCirculationContent />
    </Suspense>
  );
}
