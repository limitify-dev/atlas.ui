"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getStaffList, type Staff } from "@/lib/staff";
import { api } from "@/lib/api";
import {
  Plus,
  Upload,
  Filter,
  ChevronRight,
  CheckCircle2,
  Eye,
  MinusCircle,
  UserRound,
  X,
  Send,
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
type Module =
  | "Dashboard"
  | "Students"
  | "Teachers"
  | "Staff"
  | "Finance"
  | "Library"
  | "Attendance"
  | "Reports"
  | "Settings";

const MODULES: Module[] = [
  "Dashboard",
  "Students",
  "Teachers",
  "Staff",
  "Finance",
  "Library",
  "Attendance",
  "Reports",
  "Settings",
];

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
  staffRole: string;
  role: PermRole;
};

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

const STAFF_ROLE_OPTIONS = [
  { value: "studies", label: "Studies" },
  { value: "dos", label: "Director of Studies (DOS)" },
  { value: "discipline", label: "Discipline" },
  { value: "dm", label: "Disciplinary Master (DM)" },
  { value: "finance", label: "Finance" },
  { value: "bursar", label: "Bursar" },
  { value: "custom", label: "Custom" },
] as const;

function normalizeStaffRoleValue(staffRole?: string): string {
  const normalized = (staffRole ?? "").trim().toLowerCase();
  if (normalized === "academic" || normalized === "studies") return "studies";
  if (normalized === "director of studies" || normalized === "dos")
    return "dos";
  if (normalized === "discipline" || normalized === "disciplinary")
    return "discipline";
  if (normalized === "dm" || normalized === "disciplinary master") return "dm";
  if (normalized === "finance") return "finance";
  if (normalized === "bursar") return "bursar";
  if (normalized === "custom") return "custom";
  return "custom";
}

function mapStaffRoleToPermRole(staffRole?: string): PermRole {
  const normalized = normalizeStaffRoleValue(staffRole);
  if (normalized === "finance" || normalized === "bursar") return "Finance";
  if (normalized === "custom") return "Operations";
  return "Academic";
}

function DirectoryTab({
  staffList,
  isLoading,
  onRoleChange,
}: {
  staffList: StaffRow[];
  isLoading: boolean;
  onRoleChange?: (staffId: string, staffRole: string) => Promise<void>;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState("All Departments");
  const [role, setRole] = useState<"All Roles" | PermRole>("All Roles");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState("Bulk Action");
  const [page, setPage] = useState(1);
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
  const [roleMessage, setRoleMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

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

  async function handleRoleChange(staffId: string, nextRole: string) {
    if (!onRoleChange) return;
    setUpdatingRoleId(staffId);
    setRoleMessage(null);
    try {
      await onRoleChange(staffId, nextRole);
      setRoleMessage({ type: "success", text: "Staff role updated." });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Unable to update staff role.";
      setRoleMessage({ type: "error", text: message });
    } finally {
      setUpdatingRoleId(null);
    }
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

      {roleMessage && (
        <div
          className={`mb-4 rounded-xl border px-3 py-2 text-sm ${
            roleMessage.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {roleMessage.text}
        </div>
      )}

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
                        <select
                          value={normalizeStaffRoleValue(s.staffRole)}
                          onChange={(e) => {
                            void handleRoleChange(s.id, e.target.value);
                          }}
                          disabled={updatingRoleId === s.id}
                          className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs font-medium text-zinc-600 outline-none focus:border-[#406AAF] disabled:opacity-60"
                        >
                          {STAFF_ROLE_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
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

type ModulePermission = Record<Module, AccessLevel>;

type RoleConfig = ModulePermission & { color: string; description: string };

const ROLE_PERMISSIONS: Record<PermRole, RoleConfig> = {
  Admin: {
    color: "#406AAF",
    description: "Full access to all modules.",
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
  Academic: {
    color: "#427AB5",
    description: "Manages academic and student records.",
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
  Finance: {
    color: "#2E8C6A",
    description: "Handles fees and financial records.",
    Dashboard: "read",
    Students: "read",
    Teachers: "none",
    Staff: "none",
    Finance: "full",
    Library: "none",
    Attendance: "none",
    Reports: "read",
    Settings: "none",
  },
  Library: {
    color: "#7C3AED",
    description: "Manages books and library transactions.",
    Dashboard: "read",
    Students: "read",
    Teachers: "none",
    Staff: "none",
    Finance: "none",
    Library: "full",
    Attendance: "none",
    Reports: "none",
    Settings: "none",
  },
  Medical: {
    color: "#B45309",
    description: "Access to student health and attendance.",
    Dashboard: "read",
    Students: "read",
    Teachers: "none",
    Staff: "none",
    Finance: "none",
    Library: "none",
    Attendance: "read",
    Reports: "none",
    Settings: "none",
  },
  Operations: {
    color: "#6B7280",
    description: "Operational and facilities access.",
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
};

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
                      <AccessCell level={conf[mod]} />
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

type LogEntry = {
  ts: string;
  id: string;
  name: string;
  action: string;
  module: string;
  ip: string;
};

function AuditLogTab() {
  const [moduleFilter, setModuleFilter] = useState<"All" | Module>("All");
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    import("@/lib/api").then(({ api }) => {
      api
        .get<unknown[]>("/system-logs", { limit: 50 })
        .then((res) => {
          const items = Array.isArray(res.data)
            ? (res.data as Array<Record<string, unknown>>)
            : [];
          setLogs(
            items.map((l) => ({
              ts: new Date(String(l.createdAt ?? new Date())).toLocaleString(
                "en-GB",
                {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                },
              ),
              id: String(l.userId ?? "—"),
              name: String(l.userName ?? l.userEmail ?? "System"),
              action: String(l.action ?? l.message ?? "Activity"),
              module: String(l.module ?? "Staff") as Module,
              ip: String(l.ipAddress ?? "—"),
            })),
          );
        })
        .catch(() => setLogs([]))
        .finally(() => setIsLoading(false));
    });
  }, []);

  const filtered = useMemo(
    () =>
      logs.filter((e) => moduleFilter === "All" || e.module === moduleFilter),
    [moduleFilter, logs],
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

        {isLoading ? (
          <p className="body-font text-sm text-zinc-400 py-8 text-center">
            Loading activity…
          </p>
        ) : filtered.length === 0 ? (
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
                  const moduleColor = MODULE_COLORS[entry.module as Module];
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

// ─── Register Staff Drawer ────────────────────────────────────────────────────

const STAFF_ROLES: Array<{
  value: string;
  label: string;
  permissionRole: PermRole;
  desc: string;
}> = [
  {
    value: "studies",
    label: "Studies",
    permissionRole: "Academic",
    desc: "Academic operations and student oversight",
  },
  {
    value: "dos",
    label: "Director of Studies (DOS)",
    permissionRole: "Academic",
    desc: "Academic leadership and reports",
  },
  {
    value: "discipline",
    label: "Discipline",
    permissionRole: "Academic",
    desc: "Behavior and conduct oversight",
  },
  {
    value: "dm",
    label: "Disciplinary Master (DM)",
    permissionRole: "Academic",
    desc: "Discipline management and case review",
  },
  {
    value: "finance",
    label: "Finance",
    permissionRole: "Finance",
    desc: "Fees, payments and finance workflows",
  },
  {
    value: "bursar",
    label: "Bursar",
    permissionRole: "Finance",
    desc: "Cash handling and bursary operations",
  },
  {
    value: "custom",
    label: "Custom",
    permissionRole: "Operations",
    desc: "Custom role with manual access",
  },
];

function ModuleAccessPreview({ permRole }: { permRole: PermRole | null }) {
  if (!permRole) return null;
  const conf = ROLE_PERMISSIONS[permRole];
  return (
    <div className="rounded-xl border border-zinc-100 bg-zinc-50 p-3 space-y-2">
      <p className="body-font text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
        Module Access — {permRole}
      </p>
      <div className="grid grid-cols-3 gap-1.5">
        {MODULES.map((mod) => {
          const level = conf[mod];
          return (
            <div key={mod} className="flex items-center gap-1.5">
              {level === "full" && (
                <CheckCircle2 size={11} className="text-emerald-500 shrink-0" />
              )}
              {level === "read" && (
                <Eye size={11} className="text-amber-400 shrink-0" />
              )}
              {level === "none" && (
                <MinusCircle size={11} className="text-zinc-200 shrink-0" />
              )}
              <span
                className={`body-font text-[11px] ${level === "none" ? "text-zinc-300" : "text-zinc-600"}`}
              >
                {mod}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface RegisterForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  staffRole: string;
  joiningDate: string;
}

function RegisterDrawer({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [form, setForm] = useState<RegisterForm>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    department: "",
    staffRole: "studies",
    joiningDate: new Date().toISOString().split("T")[0],
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const selectedPermRole =
    STAFF_ROLES.find((r) => r.value === form.staffRole)?.permissionRole ?? null;

  function set(field: keyof RegisterForm, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError("First and last name are required.");
      return;
    }
    if (!form.staffRole) {
      setError("Please select a role.");
      return;
    }
    if (!form.joiningDate) {
      setError("Joining date is required.");
      return;
    }
    if (!form.email.trim() && !form.phone.trim()) {
      setError("Email or phone is required.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await api.post("/staff/register", {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        department: form.department.trim() || undefined,
        staffRole: form.staffRole,
        joiningDate: form.joiningDate,
      });
      setDone(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1400);
    } catch (e: unknown) {
      const message =
        e instanceof Error ? e.message : "Failed to register staff member.";
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    "w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 body-font text-sm text-[#1A1020] outline-none focus:border-[#406AAF] focus:bg-white transition-colors";
  const labelCls = "block body-font text-xs font-medium text-zinc-500 mb-1";

  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl z-50 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
          <h2 className="atlas-font text-base font-black text-[#1A1020] tracking-tight">
            Register Staff
          </h2>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-700 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {done ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center">
            <CheckCircle2 size={40} className="text-emerald-500" />
            <p className="atlas-font text-base font-black text-[#1A1020]">
              Staff registered!
            </p>
            <p className="body-font text-sm text-zinc-400">
              {form.email
                ? `An invite has been sent to ${form.email}.`
                : "Staff profile created."}
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex-1 overflow-y-auto flex flex-col"
          >
            <div className="flex-1 px-5 py-5 space-y-4">
              {/* Name row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>
                    First Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    className={inputCls}
                    placeholder="John"
                    value={form.firstName}
                    onChange={(e) => set("firstName", e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    Last Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    className={inputCls}
                    placeholder="Doe"
                    value={form.lastName}
                    onChange={(e) => set("lastName", e.target.value)}
                  />
                </div>
              </div>

              {/* Contact */}
              <div>
                <label className={labelCls}>
                  Email{" "}
                  <span className="text-zinc-300">(invite will be sent)</span>
                </label>
                <input
                  type="email"
                  className={inputCls}
                  placeholder="staff@school.edu"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>
                  Phone <span className="text-zinc-300">(optional)</span>
                </label>
                <input
                  className={inputCls}
                  placeholder="+250 788 000 000"
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                />
              </div>

              {/* Department + joining */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Department</label>
                  <input
                    className={inputCls}
                    placeholder="Finance"
                    value={form.department}
                    onChange={(e) => set("department", e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    Joining Date <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="date"
                    className={inputCls}
                    value={form.joiningDate}
                    onChange={(e) => set("joiningDate", e.target.value)}
                  />
                </div>
              </div>

              {/* Role + access preview */}
              <div>
                <label className={labelCls}>
                  Role & Module Access <span className="text-rose-400">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  {STAFF_ROLES.map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => set("staffRole", r.value)}
                      className={`text-left rounded-xl border px-3 py-2.5 transition-all ${
                        form.staffRole === r.value
                          ? "border-[#406AAF] bg-[#406AAF]/5"
                          : "border-zinc-200 bg-white hover:border-zinc-300"
                      }`}
                    >
                      <p
                        className={`body-font text-xs font-semibold ${form.staffRole === r.value ? "text-[#406AAF]" : "text-[#1A1020]"}`}
                      >
                        {r.label}
                      </p>
                      <p className="body-font text-[10px] text-zinc-400 mt-0.5 leading-tight">
                        {r.desc}
                      </p>
                    </button>
                  ))}
                </div>
                <ModuleAccessPreview permRole={selectedPermRole} />
              </div>

              {error && (
                <p className="body-font text-xs text-rose-600 rounded-lg bg-rose-50 border border-rose-100 px-3 py-2">
                  {error}
                </p>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-zinc-100 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 body-font text-sm font-medium text-zinc-600 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-lg py-2 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 inline-flex items-center justify-center gap-1.5 body-font text-sm font-semibold text-white bg-[#1A1020] hover:opacity-90 rounded-lg py-2 transition-opacity disabled:opacity-50"
              >
                <Send size={13} />
                {saving ? "Registering…" : "Register & Invite"}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}

// ─── Page Shell ───────────────────────────────────────────────────────────────

const TABS = ["Directory", "Permissions", "Audit Log"] as const;
type Tab = (typeof TABS)[number];

export default function StaffManagementSketch() {
  const [activeTab, setActiveTab] = useState<Tab>("Directory");
  const [apiStaff, setApiStaff] = useState<Staff[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showRegister, setShowRegister] = useState(false);

  const refreshStaff = () => {
    setIsLoading(true);
    return getStaffList(1, 200)
      .then((res) => setApiStaff(res.items))
      .catch(() => setApiStaff([]))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    let isActive = true;

    const loadStaff = async () => {
      try {
        const res = await getStaffList(1, 200);
        if (!isActive) return;
        setApiStaff(res.items);
      } catch {
        if (!isActive) return;
        setApiStaff([]);
      } finally {
        if (isActive) setIsLoading(false);
      }
    };

    void loadStaff();

    return () => {
      isActive = false;
    };
  }, []);

  // Map API staff to local StaffRow type
  const staffRows: StaffRow[] = useMemo(() => {
    if (!apiStaff.length) return [];
    return apiStaff.map((s) => ({
      id: s.id,
      name: `${s.firstName} ${s.lastName}`,
      jobTitle: s.staffRole || "Staff",
      department: s.department || "—",
      email: s.user?.email || "—",
      phone: s.user?.phone || "—",
      joiningDate: s.joiningDate
        ? new Date(s.joiningDate).toLocaleDateString()
        : "—",
      status: (s.user?.status === "ACTIVE"
        ? "Active"
        : s.user?.status === "ON_LEAVE"
          ? "On Leave"
          : "Active") as Status,
      gender: "Male" as "Male" | "Female", // Staff model has no gender field
      staffRole: s.staffRole ?? "operations",
      role: mapStaffRoleToPermRole(s.staffRole),
    }));
  }, [apiStaff]);

  // Use API data when available, fall back to empty for display
  const displayStaff = staffRows.length > 0 ? staffRows : [];

  const totalMale = displayStaff.filter((s) => s.gender === "Male").length;
  const totalFemale = displayStaff.filter((s) => s.gender === "Female").length;
  const malePct =
    displayStaff.length > 0
      ? Math.round((totalMale / displayStaff.length) * 100)
      : 0;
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
          <button
            onClick={() => setShowRegister(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white hover:opacity-80 transition-opacity"
          >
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

      {activeTab === "Directory" && (
        <DirectoryTab
          staffList={displayStaff}
          isLoading={isLoading}
          onRoleChange={async (staffId, nextRole) => {
            await api.patch(`/staff/${staffId}`, { staffRole: nextRole });
            await refreshStaff();
          }}
        />
      )}
      {activeTab === "Permissions" && (
        <PermissionsTab staffList={displayStaff} />
      )}
      {activeTab === "Audit Log" && <AuditLogTab />}

      {showRegister && (
        <RegisterDrawer
          onClose={() => setShowRegister(false)}
          onSuccess={() => {
            void refreshStaff();
          }}
        />
      )}
    </div>
  );
}
