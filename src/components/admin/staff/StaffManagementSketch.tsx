"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getStaffList, type Staff } from "@/lib/staff";
import {
  Plus,
  Upload,
  Filter,
  ChevronRight,
  CheckCircle2,
  Eye,
  MinusCircle,
  UserRound,
} from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import SketchPill from "@/components/admin/common/SketchPill";
import AcademicsSectionHeader from "../academics/shared/AcademicsSectionHeader";

// ─── Types ────────────────────────────────────────────────────────────────────

type Status = "Active" | "On Leave" | "Probation";
type PermRole =
  | "Admin"
  | "Academic"
  | "Finance"
  | "Library"
  | "Medical"
  | "Operations";
type AccessLevel = "full" | "read" | "none";

type StaffRow = {
  id: string;
  name: string;
  jobTitle: string;
  department: string;
  email: string;
  phone: string;
  joiningDate: string;
  status: Status;
  gender: "Male" | "Female";
  role: PermRole;
};

// ─── Staff Data ───────────────────────────────────────────────────────────────

const staff: StaffRow[] = [
  {
    id: "S-001",
    name: "Margaret Otieno",
    jobTitle: "Principal",
    department: "Administration",
    email: "m.otieno@atlas.ac",
    phone: "+254 700 001 001",
    joiningDate: "02 Jan 2010",
    status: "Active",
    gender: "Female",
    role: "Admin",
  },
  {
    id: "S-002",
    name: "Bernard Wachira",
    jobTitle: "Vice Principal",
    department: "Administration",
    email: "b.wachira@atlas.ac",
    phone: "+254 700 001 002",
    joiningDate: "14 Mar 2012",
    status: "Active",
    gender: "Male",
    role: "Admin",
  },
  {
    id: "S-003",
    name: "Jacob Owino",
    jobTitle: "Head of Sciences",
    department: "Sciences",
    email: "j.owino@atlas.ac",
    phone: "+254 700 001 003",
    joiningDate: "15 Mar 2018",
    status: "Active",
    gender: "Male",
    role: "Academic",
  },
  {
    id: "S-004",
    name: "Aisha Kamau",
    jobTitle: "Head of Languages",
    department: "Languages",
    email: "a.kamau@atlas.ac",
    phone: "+254 700 001 004",
    joiningDate: "22 Jul 2019",
    status: "Active",
    gender: "Female",
    role: "Academic",
  },
  {
    id: "S-005",
    name: "Noah Kiptoo",
    jobTitle: "Head of Mathematics",
    department: "Mathematics",
    email: "n.kiptoo@atlas.ac",
    phone: "+254 700 001 005",
    joiningDate: "10 Jan 2017",
    status: "Active",
    gender: "Male",
    role: "Academic",
  },
  {
    id: "S-006",
    name: "Grace Mwende",
    jobTitle: "Head of Humanities",
    department: "Humanities",
    email: "g.mwende@atlas.ac",
    phone: "+254 700 001 006",
    joiningDate: "05 Sep 2020",
    status: "Active",
    gender: "Female",
    role: "Academic",
  },
  {
    id: "S-007",
    name: "Peter Njoroge",
    jobTitle: "Teacher",
    department: "Sciences",
    email: "p.njoroge@atlas.ac",
    phone: "+254 700 001 007",
    joiningDate: "30 May 2016",
    status: "Active",
    gender: "Male",
    role: "Academic",
  },
  {
    id: "S-008",
    name: "Linda Mensah",
    jobTitle: "Teacher",
    department: "Arts",
    email: "l.mensah@atlas.ac",
    phone: "+254 700 001 008",
    joiningDate: "12 Nov 2021",
    status: "Active",
    gender: "Female",
    role: "Academic",
  },
  {
    id: "S-009",
    name: "Samuel Wanjiku",
    jobTitle: "Teacher",
    department: "Languages",
    email: "s.wanjiku@atlas.ac",
    phone: "+254 700 001 009",
    joiningDate: "18 Feb 2019",
    status: "On Leave",
    gender: "Male",
    role: "Academic",
  },
  {
    id: "S-010",
    name: "Emily Achieng",
    jobTitle: "Teacher",
    department: "Mathematics",
    email: "e.achieng@atlas.ac",
    phone: "+254 700 001 010",
    joiningDate: "25 Aug 2018",
    status: "Active",
    gender: "Female",
    role: "Academic",
  },
  {
    id: "S-011",
    name: "Michael Otieno",
    jobTitle: "Teacher",
    department: "Sciences",
    email: "m.otieno2@atlas.ac",
    phone: "+254 700 001 011",
    joiningDate: "03 Dec 2017",
    status: "Probation",
    gender: "Male",
    role: "Academic",
  },
  {
    id: "S-012",
    name: "Sophia Adhiambo",
    jobTitle: "Teacher",
    department: "Humanities",
    email: "s.adhiambo@atlas.ac",
    phone: "+254 700 001 012",
    joiningDate: "14 Apr 2020",
    status: "Active",
    gender: "Female",
    role: "Academic",
  },
  {
    id: "S-013",
    name: "Ruth Kariuki",
    jobTitle: "Finance Officer",
    department: "Finance",
    email: "r.kariuki@atlas.ac",
    phone: "+254 700 001 013",
    joiningDate: "08 Jun 2015",
    status: "Active",
    gender: "Female",
    role: "Finance",
  },
  {
    id: "S-014",
    name: "Dennis Mutua",
    jobTitle: "Finance Assistant",
    department: "Finance",
    email: "d.mutua@atlas.ac",
    phone: "+254 700 001 014",
    joiningDate: "19 Jan 2022",
    status: "Active",
    gender: "Male",
    role: "Finance",
  },
  {
    id: "S-015",
    name: "Patricia Oloo",
    jobTitle: "Librarian",
    department: "Library",
    email: "p.oloo@atlas.ac",
    phone: "+254 700 001 015",
    joiningDate: "01 Apr 2014",
    status: "Active",
    gender: "Female",
    role: "Library",
  },
  {
    id: "S-016",
    name: "Kevin Barasa",
    jobTitle: "Library Assistant",
    department: "Library",
    email: "k.barasa@atlas.ac",
    phone: "+254 700 001 016",
    joiningDate: "15 Sep 2023",
    status: "Active",
    gender: "Male",
    role: "Library",
  },
  {
    id: "S-017",
    name: "Winnie Chege",
    jobTitle: "School Nurse",
    department: "Medical",
    email: "w.chege@atlas.ac",
    phone: "+254 700 001 017",
    joiningDate: "20 Feb 2019",
    status: "Active",
    gender: "Female",
    role: "Medical",
  },
  {
    id: "S-018",
    name: "Allan Gitau",
    jobTitle: "IT Administrator",
    department: "IT",
    email: "a.gitau@atlas.ac",
    phone: "+254 700 001 018",
    joiningDate: "11 Mar 2021",
    status: "Active",
    gender: "Male",
    role: "Admin",
  },
  {
    id: "S-019",
    name: "Joyce Wambui",
    jobTitle: "Receptionist",
    department: "Administration",
    email: "j.wambui@atlas.ac",
    phone: "+254 700 001 019",
    joiningDate: "07 Aug 2020",
    status: "Active",
    gender: "Female",
    role: "Operations",
  },
  {
    id: "S-020",
    name: "Moses Kimani",
    jobTitle: "Security Officer",
    department: "Security",
    email: "m.kimani@atlas.ac",
    phone: "+254 700 001 020",
    joiningDate: "03 Jan 2018",
    status: "Active",
    gender: "Male",
    role: "Operations",
  },
  {
    id: "S-021",
    name: "Caroline Nduta",
    jobTitle: "Caretaker",
    department: "Operations",
    email: "c.nduta@atlas.ac",
    phone: "+254 700 001 021",
    joiningDate: "28 Nov 2016",
    status: "Active",
    gender: "Female",
    role: "Operations",
  },
  {
    id: "S-022",
    name: "Brian Odhiambo",
    jobTitle: "Teacher",
    department: "Arts",
    email: "b.odhiambo@atlas.ac",
    phone: "+254 700 001 022",
    joiningDate: "06 Sep 2022",
    status: "Probation",
    gender: "Male",
    role: "Academic",
  },
];

// ─── Permissions ──────────────────────────────────────────────────────────────

const MODULES = [
  "Dashboard",
  "Students",
  "Teachers",
  "Staff",
  "Finance",
  "Library",
  "Attendance",
  "Reports",
  "Settings",
] as const;
type Module = (typeof MODULES)[number];

const ROLE_PERMISSIONS: Record<
  PermRole,
  { color: string; description: string; access: Record<Module, AccessLevel> }
> = {
  Admin: {
    color: "#406AAF",
    description:
      "Unrestricted system access. Manages users, roles, and global settings.",
    access: {
      Dashboard: "full",
      Students: "full",
      Teachers: "full",
      Staff: "full",
      Finance: "full",
      Library: "full",
      Attendance: "full",
      Reports: "full",
      Settings: "full",
    },
  },
  Academic: {
    color: "#427AB5",
    description:
      "Academic operations — students, classes, attendance, and grades.",
    access: {
      Dashboard: "read",
      Students: "full",
      Teachers: "read",
      Staff: "none",
      Finance: "none",
      Library: "read",
      Attendance: "full",
      Reports: "read",
      Settings: "none",
    },
  },
  Finance: {
    color: "#427AB5",
    description: "Fee collection, payments, and financial reporting.",
    access: {
      Dashboard: "read",
      Students: "read",
      Teachers: "none",
      Staff: "none",
      Finance: "full",
      Library: "none",
      Attendance: "none",
      Reports: "full",
      Settings: "none",
    },
  },
  Library: {
    color: "#406AAF",
    description: "Book inventory and student borrowing management.",
    access: {
      Dashboard: "read",
      Students: "read",
      Teachers: "none",
      Staff: "none",
      Finance: "none",
      Library: "full",
      Attendance: "none",
      Reports: "read",
      Settings: "none",
    },
  },
  Medical: {
    color: "#406AAF",
    description: "Student health records and medical notes.",
    access: {
      Dashboard: "read",
      Students: "read",
      Teachers: "none",
      Staff: "none",
      Finance: "none",
      Library: "none",
      Attendance: "read",
      Reports: "read",
      Settings: "none",
    },
  },
  Operations: {
    color: "#888",
    description: "General staff with read-only access to the dashboard.",
    access: {
      Dashboard: "read",
      Students: "none",
      Teachers: "none",
      Staff: "none",
      Finance: "none",
      Library: "none",
      Attendance: "none",
      Reports: "none",
      Settings: "none",
    },
  },
};

// ─── Audit Log Data ───────────────────────────────────────────────────────────

type LogEntry = {
  ts: string;
  id: string;
  name: string;
  action: string;
  module: Module;
  ip: string;
};

const auditLog: LogEntry[] = [
  {
    ts: "25 Apr 2026, 09:14",
    id: "S-018",
    name: "Allan Gitau",
    action: "Updated permissions for Academic role",
    module: "Staff",
    ip: "192.168.1.42",
  },
  {
    ts: "25 Apr 2026, 08:51",
    id: "S-001",
    name: "Margaret Otieno",
    action: "Registered new staff: Brian Odhiambo",
    module: "Staff",
    ip: "192.168.1.10",
  },
  {
    ts: "25 Apr 2026, 08:30",
    id: "S-013",
    name: "Ruth Kariuki",
    action: "Posted fee payment for student #1406",
    module: "Finance",
    ip: "192.168.1.55",
  },
  {
    ts: "24 Apr 2026, 16:45",
    id: "S-003",
    name: "Jacob Owino",
    action: "Updated exam results — Physics Class 10 Blue",
    module: "Students",
    ip: "192.168.1.33",
  },
  {
    ts: "24 Apr 2026, 15:20",
    id: "S-015",
    name: "Patricia Oloo",
    action: "Checked out book BK-401 to student #1688",
    module: "Library",
    ip: "192.168.1.61",
  },
  {
    ts: "24 Apr 2026, 14:08",
    id: "S-004",
    name: "Aisha Kamau",
    action: "Marked attendance — Class 9 Green",
    module: "Attendance",
    ip: "192.168.1.28",
  },
  {
    ts: "24 Apr 2026, 11:33",
    id: "S-018",
    name: "Allan Gitau",
    action: "Reset password for staff S-009",
    module: "Staff",
    ip: "192.168.1.42",
  },
  {
    ts: "24 Apr 2026, 10:05",
    id: "S-002",
    name: "Bernard Wachira",
    action: "Generated Term 2 academic report",
    module: "Reports",
    ip: "192.168.1.11",
  },
  {
    ts: "23 Apr 2026, 17:00",
    id: "S-005",
    name: "Noah Kiptoo",
    action: "Added assignment — Algebra Worksheet",
    module: "Students",
    ip: "192.168.1.35",
  },
  {
    ts: "23 Apr 2026, 14:22",
    id: "S-013",
    name: "Ruth Kariuki",
    action: "Sent overdue fee notice to 3 students",
    module: "Finance",
    ip: "192.168.1.55",
  },
  {
    ts: "23 Apr 2026, 12:15",
    id: "S-001",
    name: "Margaret Otieno",
    action: "Updated school settings — Term dates",
    module: "Settings",
    ip: "192.168.1.10",
  },
  {
    ts: "22 Apr 2026, 09:48",
    id: "S-017",
    name: "Winnie Chege",
    action: "Added health note for student #1732",
    module: "Students",
    ip: "192.168.1.70",
  },
  {
    ts: "22 Apr 2026, 08:22",
    id: "S-010",
    name: "Emily Achieng",
    action: "Posted assignment scores — Geometry Class 8",
    module: "Students",
    ip: "192.168.1.39",
  },
  {
    ts: "21 Apr 2026, 16:10",
    id: "S-014",
    name: "Dennis Mutua",
    action: "Reconciled term fee ledger",
    module: "Finance",
    ip: "192.168.1.56",
  },
  {
    ts: "21 Apr 2026, 11:04",
    id: "S-015",
    name: "Patricia Oloo",
    action: "Marked book BK-188 as overdue",
    module: "Library",
    ip: "192.168.1.61",
  },
];

const MODULE_COLORS: Record<Module, string> = {
  Dashboard: "#406AAF",
  Students: "#427AB5",
  Teachers: "#427AB5",
  Staff: "#406AAF",
  Finance: "#427AB5",
  Library: "#406AAF",
  Attendance: "#F7DD7D",
  Reports: "#F7DD7D",
  Settings: "#888",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_TONE: Record<Status, "good" | "warn" | "neutral"> = {
  Active: "good",
  "On Leave": "warn",
  Probation: "neutral",
};

// ─── Directory Tab ─────────────────────────────────────────────────────────────

const PAGE_SIZE = 20;
const DEPARTMENTS = [
  "All Departments",
  "Administration",
  "Sciences",
  "Languages",
  "Mathematics",
  "Humanities",
  "Arts",
  "Finance",
  "Library",
  "Medical",
  "IT",
  "Security",
  "Operations",
];
const ROLES: Array<"All Roles" | PermRole> = [
  "All Roles",
  "Admin",
  "Academic",
  "Finance",
  "Library",
  "Medical",
  "Operations",
];

function DirectoryTab({ staffList, isLoading }: { staffList: StaffRow[]; isLoading: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState("All Departments");
  const [role, setRole] = useState<"All Roles" | PermRole>("All Roles");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState("Bulk Action");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return staffList.filter(
      (s) =>
        (!query ||
          s.name.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q)) &&
        (dept === "All Departments" || s.department === dept) &&
        (role === "All Roles" || s.role === role),
    );
  }, [query, dept, role, staffList]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const allPageSelected =
    pageRows.length > 0 && pageRows.every((r) => selectedIds.includes(r.id));
  const toggleAll = () => {
    if (allPageSelected) {
      setSelectedIds((p) =>
        p.filter((id) => !pageRows.some((r) => r.id === id)),
      );
    } else {
      setSelectedIds((p) =>
        Array.from(new Set([...p, ...pageRows.map((r) => r.id)])),
      );
    }
  };
  const toggleOne = (id: string) =>
    setSelectedIds((p) =>
      p.includes(id) ? p.filter((x) => x !== id) : [...p, id],
    );

  function resetPage() {
    setPage(1);
  }

  return (
    <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
          Staff Directory
        </h3>
        <p className="body-font text-xs text-zinc-400">
          {filtered.length} of {isLoading ? "—" : staffList.length} shown
        </p>
      </div>

      {/* Filters */}
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            resetPage();
          }}
          placeholder="Search by name or staff ID…"
          className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 body-font text-sm outline-none focus:border-[#406AAF] focus:bg-white transition-all placeholder:text-zinc-400"
        />
        <select
          value={dept}
          onChange={(e) => {
            setDept(e.target.value);
            resetPage();
          }}
          className="rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-600 cursor-pointer"
        >
          {DEPARTMENTS.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value as typeof role);
            resetPage();
          }}
          className="rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-600 cursor-pointer"
        >
          {ROLES.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <button className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 body-font text-sm text-zinc-600 hover:bg-zinc-100 transition-colors">
          <Filter size={14} /> More
        </button>
      </div>

      {/* Bulk action bar */}
      {selectedIds.length > 0 && (
        <div className="mb-4 flex items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2">
          <p className="body-font text-xs text-zinc-500">
            {selectedIds.length} selected
          </p>
          <div className="flex items-center gap-2">
            <select
              value={bulkAction}
              onChange={(e) => setBulkAction(e.target.value)}
              className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs text-zinc-600"
            >
              {[
                "Bulk Action",
                "Change Role",
                "Send Notice",
                "Mark On Leave",
                "Deactivate",
              ].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
            <button
              disabled={bulkAction === "Bulk Action"}
              className="rounded-lg bg-[#1A1020] px-3 py-1.5 body-font text-xs font-semibold text-white disabled:opacity-40"
            >
              Apply
            </button>
            <button
              onClick={() => setSelectedIds([])}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs text-zinc-500 hover:bg-zinc-100 transition-colors"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="body-font text-sm text-zinc-400 py-8 text-center">
          No staff match your filters.
        </p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table
              className="w-full body-font text-sm"
              style={{ minWidth: "1000px" }}
            >
              <thead>
                <tr className="text-left text-zinc-400">
                  <th className="px-4 py-2.5">
                    <input
                      type="checkbox"
                      checked={allPageSelected}
                      onChange={toggleAll}
                      className="h-4 w-4 accent-[#406AAF]"
                    />
                  </th>
                  {[
                    "Staff Member",
                    "Title",
                    "Department",
                    "Email",
                    "Joining Date",
                    "Role",
                    "Status",
                    "",
                  ].map((col) => (
                    <th key={col} className="px-4 py-2.5 font-medium">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((s) => {
                  const roleConf = ROLE_PERMISSIONS[s.role];
                  return (
                    <tr
                      key={s.id}
                      className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(s.id)}
                          onChange={() => toggleOne(s.id)}
                          className="h-4 w-4 accent-[#406AAF]"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#406AAF] text-white">
                            <UserRound size={14} strokeWidth={2.2} />
                          </div>
                          <div>
                            <p className="font-semibold text-[#1A1020] leading-tight">
                              {s.name}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-zinc-600 font-medium">
                        {s.jobTitle}
                      </td>
                      <td className="px-4 py-3 text-zinc-500">
                        {s.department}
                      </td>
                      <td className="px-4 py-3 text-zinc-400 text-xs">
                        {s.email}
                      </td>
                      <td className="px-4 py-3 text-zinc-500">
                        {s.joiningDate}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 body-font text-xs font-medium"
                          style={{
                            color: roleConf.color,
                          }}
                        >
                          {s.role}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <SketchPill tone={STATUS_TONE[s.status]}>
                          {s.status}
                        </SketchPill>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => router.push(`/staff/${s.id}`)}
                          className="inline-flex items-center gap-1 body-font text-xs font-semibold text-[#406AAF] hover:text-[#1A1020] transition-colors"
                        >
                          View <ChevronRight size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between gap-4 border-t border-zinc-100 pt-4">
            <p className="body-font text-xs text-zinc-400">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, filtered.length)} of{" "}
              {filtered.length}
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 rounded-lg border border-zinc-200 body-font text-xs text-zinc-600 hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  onClick={() => setPage(n)}
                  className={`h-7 w-7 rounded-lg body-font text-xs font-medium transition-colors ${
                    n === currentPage
                      ? "bg-[#1A1020] text-white"
                      : "border border-zinc-200 text-zinc-500 hover:bg-zinc-50"
                  }`}
                >
                  {n}
                </button>
              ))}
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 rounded-lg border border-zinc-200 body-font text-xs text-zinc-600 hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </SketchCard>
  );
}

// ─── Permissions Tab ───────────────────────────────────────────────────────────

const PERM_ROLES = Object.keys(ROLE_PERMISSIONS) as PermRole[];

function AccessCell({ level }: { level: AccessLevel }) {
  if (level === "full")
    return (
      <div className="flex flex-col items-center gap-0.5">
        <CheckCircle2 size={14} className="text-emerald-500" />
        <span className="body-font text-[10px] text-emerald-500">Full</span>
      </div>
    );
  if (level === "read")
    return (
      <div className="flex flex-col items-center gap-0.5">
        <Eye size={14} className="text-amber-400" />
        <span className="body-font text-[10px] text-amber-400">Read</span>
      </div>
    );
  return <MinusCircle size={14} className="text-zinc-200 mx-auto" />;
}

function PermissionsTab({ staffList }: { staffList: StaffRow[] }) {
  return (
    <SketchCard className="bg-white border border-zinc-200/70">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
          Role Permissions
        </h3>
        <div className="flex items-center gap-4 body-font text-xs text-zinc-400">
          <span className="flex items-center gap-1">
            <CheckCircle2 size={11} className="text-emerald-500" /> Full access
          </span>
          <span className="flex items-center gap-1">
            <Eye size={11} className="text-amber-400" /> Read only
          </span>
          <span className="flex items-center gap-1">
            <MinusCircle size={11} className="text-zinc-300" /> No access
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table
          className="w-full body-font text-sm"
          style={{ minWidth: "760px" }}
        >
          <thead>
            <tr className="text-left">
              <th className="px-4 py-3 font-medium text-zinc-400 w-36">Role</th>
              {MODULES.map((mod) => (
                <th
                  key={mod}
                  className="px-2 py-3 font-medium text-zinc-400 text-center text-xs"
                >
                  {mod}
                </th>
              ))}
              <th className="px-4 py-3 font-medium text-zinc-400 text-xs">
                Staff
              </th>
            </tr>
          </thead>
          <tbody>
            {PERM_ROLES.map((roleName) => {
              const conf = ROLE_PERMISSIONS[roleName];
              const count = staffList.filter((s) => s.role === roleName).length;
              return (
                <tr
                  key={roleName}
                  className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors"
                >
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: conf.color }}
                      />
                      <div>
                        <p className="font-semibold text-[#1A1020] text-xs">
                          {roleName}
                        </p>
                        <p className="text-[10px] text-zinc-400 leading-tight mt-0.5 max-w-27.5">
                          {conf.description.split(".")[0]}.
                        </p>
                      </div>
                    </div>
                  </td>
                  {MODULES.map((mod) => (
                    <td
                      key={mod}
                      className="px-2 py-4 text-center align-middle"
                    >
                      <AccessCell level={conf.access[mod]} />
                    </td>
                  ))}
                  <td className="px-4 py-4">
                    <span
                      className="inline-flex rounded-full px-2.5 py-1 body-font text-xs font-medium"
                      style={{
                        backgroundColor: `${conf.color}18`,
                        color: conf.color,
                      }}
                    >
                      {count}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </SketchCard>
  );
}

// ─── Audit Log Tab ─────────────────────────────────────────────────────────────

function AuditLogTab() {
  const [moduleFilter, setModuleFilter] = useState<"All" | Module>("All");

  const filtered = useMemo(
    () =>
      auditLog.filter(
        (e) => moduleFilter === "All" || e.module === moduleFilter,
      ),
    [moduleFilter],
  );

  return (
    <div className="space-y-4">
      <SketchCard className="bg-white border border-zinc-200/70">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
            System Activity
          </h3>
          <div className="flex items-center gap-1.5 flex-wrap">
            {(["All", ...MODULES] as const).map((m) => (
              <button
                key={m}
                onClick={() => setModuleFilter(m as typeof moduleFilter)}
                className={`px-3 py-1 rounded-full text-xs font-medium body-font transition-all ${
                  moduleFilter === m
                    ? "bg-[#1A1020] text-white"
                    : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="body-font text-sm text-zinc-400 py-8 text-center">
            No activity for this module.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table
              className="w-full body-font text-sm"
              style={{ minWidth: "760px" }}
            >
              <thead>
                <tr className="text-left text-zinc-400">
                  {[
                    "Timestamp",
                    "Staff Member",
                    "Action",
                    "Module",
                    "IP Address",
                  ].map((col) => (
                    <th key={col} className="px-4 py-2.5 font-medium">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((entry, i) => {
                  const moduleColor = MODULE_COLORS[entry.module];
                  return (
                    <tr
                      key={i}
                      className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors"
                    >
                      <td className="px-4 py-3 text-zinc-400 text-xs whitespace-nowrap">
                        {entry.ts}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#406AAF] text-white">
                            <UserRound size={11} strokeWidth={2.2} />
                          </div>
                          <span className="font-medium text-[#1A1020]">
                            {entry.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-zinc-500 max-w-xs">
                        {entry.action}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="inline-flex rounded-full px-2.5 py-1 body-font text-xs font-medium"
                          style={{
                            backgroundColor: `${moduleColor}18`,
                            color: moduleColor,
                          }}
                        >
                          {entry.module}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-zinc-400 text-xs font-mono">
                        {entry.ip}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SketchCard>
    </div>
  );
}

// ─── Page Shell ───────────────────────────────────────────────────────────────

const TABS = ["Directory", "Permissions", "Audit Log"] as const;
type Tab = (typeof TABS)[number];

export default function StaffManagementSketch() {
  const [activeTab, setActiveTab] = useState<Tab>("Directory");
  const [apiStaff, setApiStaff] = useState<Staff[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getStaffList(1, 200)
      .then((res) => setApiStaff(res.items))
      .catch(() => setApiStaff([]))
      .finally(() => setIsLoading(false));
  }, []);

  // Map API staff to local StaffRow type
  const staffRows: StaffRow[] = useMemo(() => {
    if (!apiStaff.length) return [];
    return apiStaff.map((s) => ({
      id: s.employeeId || s.id,
      name: `${s.firstName} ${s.lastName}`,
      jobTitle: s.jobTitle || "Staff",
      department: s.department || "—",
      email: s.email || "—",
      phone: s.phone || "—",
      joiningDate: s.joinDate || "—",
      status: (s.status === "ACTIVE" ? "Active" : s.status === "ON_LEAVE" ? "On Leave" : "Probation") as Status,
      gender: (s.gender === "FEMALE" ? "Female" : "Male") as "Male" | "Female",
      role: (s.role || "Admin") as PermRole,
    }));
  }, [apiStaff]);

  // Use API data when available, fall back to empty for display
  const displayStaff = staffRows.length > 0 ? staffRows : [];

  const totalMale = displayStaff.filter((s) => s.gender === "Male").length;
  const totalFemale = displayStaff.filter((s) => s.gender === "Female").length;
  const malePct = displayStaff.length > 0 ? Math.round((totalMale / displayStaff.length) * 100) : 0;
  const femalePct = 100 - malePct;

  return (
    <div className="p-4 sm:p-6 space-y-5">
      <AcademicsSectionHeader
        title="Staff Management"
        subtitle="Manage staff profiles and directory operations. Use the filters to find specific staff members"
        breadcrumbs={["Dashboard", "Staff"]}
      />
      {/* Page header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          <div>
            <p className="body-font text-xs text-zinc-400 mb-0.5">
              Total Staff
            </p>
            <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
              {isLoading ? "—" : displayStaff.length}
            </p>
          </div>
          <div className="h-10 w-px bg-zinc-200" />
          <div className="space-y-1.5">
            <div className="flex items-center gap-4 body-font text-xs">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#406AAF]" />
                <span className="text-zinc-500">Male</span>
                <span className="font-semibold text-[#1A1020]">
                  {totalMale}
                </span>
                <span className="text-zinc-300">·</span>
                <span className="text-zinc-400">{malePct}%</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#F7DD7D]" />
                <span className="text-zinc-500">Female</span>
                <span className="font-semibold text-[#1A1020]">
                  {totalFemale}
                </span>
                <span className="text-zinc-300">·</span>
                <span className="text-zinc-400">{femalePct}%</span>
              </div>
            </div>
            <div className="flex h-1.5 w-40 overflow-hidden rounded-full bg-zinc-100">
              <div
                className="h-full bg-[#406AAF]"
                style={{ width: `${malePct}%` }}
              />
              <div className="h-full flex-1 bg-[#F7DD7D]" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors">
            <Upload size={13} /> Import
          </button>
          <button className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white hover:opacity-80 transition-opacity">
            <Plus size={13} /> Register Staff
          </button>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex items-center gap-1 bg-zinc-50 border border-zinc-200/70 rounded-2xl p-1 w-fit">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-medium body-font transition-all ${
              activeTab === tab
                ? "bg-white text-[#1A1020] shadow-sm"
                : "text-zinc-400 hover:text-zinc-600"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Directory" && <DirectoryTab staffList={displayStaff} isLoading={isLoading} />}
      {activeTab === "Permissions" && <PermissionsTab staffList={displayStaff} />}
      {activeTab === "Audit Log" && <AuditLogTab />}
    </div>
  );
}
