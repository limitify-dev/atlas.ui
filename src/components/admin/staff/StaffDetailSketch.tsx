"use client";

import { useState } from "react";
import {
  ChevronLeft,
  CheckCircle2,
  Eye,
  MinusCircle,
  ShieldCheck,
  LayoutDashboard,
  Users,
  GraduationCap,
  Briefcase,
  DollarSign,
  BookOpen,
  CalendarCheck,
  BarChart2,
  Settings as SettingsIcon,
  Mail,
  Phone,
  Calendar,
  Building2,
  FileText,
  Upload,
  ChevronDown,
  Pencil,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import SketchCard from "@/components/admin/common/SketchCard";
import SketchPill from "@/components/admin/common/SketchPill";

// ─── Types ────────────────────────────────────────────────────────────────────
// In production these would live in a shared @/types/staff module.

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

// ─── Module constants ─────────────────────────────────────────────────────────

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

function ModuleIcon({ module }: { module: Module }) {
  const color = MODULE_COLORS[module];
  const props = { size: 13, style: { color } };
  switch (module) {
    case "Dashboard":  return <LayoutDashboard {...props} />;
    case "Students":   return <Users {...props} />;
    case "Teachers":   return <GraduationCap {...props} />;
    case "Staff":      return <Briefcase {...props} />;
    case "Finance":    return <DollarSign {...props} />;
    case "Library":    return <BookOpen {...props} />;
    case "Attendance": return <CalendarCheck {...props} />;
    case "Reports":    return <BarChart2 {...props} />;
    case "Settings":   return <SettingsIcon {...props} />;
  }
}

// ─── Role permissions ─────────────────────────────────────────────────────────

const ROLE_PERMISSIONS: Record<
  PermRole,
  { color: string; description: string; access: Record<Module, AccessLevel> }
> = {
  Admin: {
    color: "#406AAF",
    description:
      "Unrestricted system access. Manages users, roles, and global settings.",
    access: {
      Dashboard: "full", Students: "full", Teachers: "full", Staff: "full",
      Finance: "full", Library: "full", Attendance: "full", Reports: "full", Settings: "full",
    },
  },
  Academic: {
    color: "#427AB5",
    description:
      "Academic operations — students, classes, attendance, and grades.",
    access: {
      Dashboard: "read", Students: "full", Teachers: "read", Staff: "none",
      Finance: "none", Library: "read", Attendance: "full", Reports: "read", Settings: "none",
    },
  },
  Finance: {
    color: "#427AB5",
    description: "Fee collection, payments, and financial reporting.",
    access: {
      Dashboard: "read", Students: "read", Teachers: "none", Staff: "none",
      Finance: "full", Library: "none", Attendance: "none", Reports: "full", Settings: "none",
    },
  },
  Library: {
    color: "#406AAF",
    description: "Book inventory and student borrowing management.",
    access: {
      Dashboard: "read", Students: "read", Teachers: "none", Staff: "none",
      Finance: "none", Library: "full", Attendance: "none", Reports: "read", Settings: "none",
    },
  },
  Medical: {
    color: "#406AAF",
    description: "Student health records and medical notes.",
    access: {
      Dashboard: "read", Students: "read", Teachers: "none", Staff: "none",
      Finance: "none", Library: "none", Attendance: "read", Reports: "read", Settings: "none",
    },
  },
  Operations: {
    color: "#888",
    description: "General staff with read-only access to the dashboard.",
    access: {
      Dashboard: "read", Students: "none", Teachers: "none", Staff: "none",
      Finance: "none", Library: "none", Attendance: "none", Reports: "none", Settings: "none",
    },
  },
};

const PERM_ROLES: PermRole[] = [
  "Admin", "Academic", "Finance", "Library", "Medical", "Operations",
];

// ─── Staff data ───────────────────────────────────────────────────────────────

const staff: StaffRow[] = [
  { id: "S-001", name: "Margaret Otieno",  jobTitle: "Principal",           department: "Administration", email: "m.otieno@atlas.ac",   phone: "+254 700 001 001", joiningDate: "02 Jan 2010", status: "Active",    gender: "Female", role: "Admin"      },
  { id: "S-002", name: "Bernard Wachira",  jobTitle: "Vice Principal",      department: "Administration", email: "b.wachira@atlas.ac",  phone: "+254 700 001 002", joiningDate: "14 Mar 2012", status: "Active",    gender: "Male",   role: "Admin"      },
  { id: "S-003", name: "Jacob Owino",      jobTitle: "Head of Sciences",    department: "Sciences",       email: "j.owino@atlas.ac",    phone: "+254 700 001 003", joiningDate: "15 Mar 2018", status: "Active",    gender: "Male",   role: "Academic"   },
  { id: "S-004", name: "Aisha Kamau",      jobTitle: "Head of Languages",   department: "Languages",      email: "a.kamau@atlas.ac",    phone: "+254 700 001 004", joiningDate: "22 Jul 2019", status: "Active",    gender: "Female", role: "Academic"   },
  { id: "S-005", name: "Noah Kiptoo",      jobTitle: "Head of Mathematics", department: "Mathematics",    email: "n.kiptoo@atlas.ac",   phone: "+254 700 001 005", joiningDate: "10 Jan 2017", status: "Active",    gender: "Male",   role: "Academic"   },
  { id: "S-006", name: "Grace Mwende",     jobTitle: "Head of Humanities",  department: "Humanities",     email: "g.mwende@atlas.ac",   phone: "+254 700 001 006", joiningDate: "05 Sep 2020", status: "Active",    gender: "Female", role: "Academic"   },
  { id: "S-007", name: "Peter Njoroge",    jobTitle: "Teacher",             department: "Sciences",       email: "p.njoroge@atlas.ac",  phone: "+254 700 001 007", joiningDate: "30 May 2016", status: "Active",    gender: "Male",   role: "Academic"   },
  { id: "S-008", name: "Linda Mensah",     jobTitle: "Teacher",             department: "Arts",           email: "l.mensah@atlas.ac",   phone: "+254 700 001 008", joiningDate: "12 Nov 2021", status: "Active",    gender: "Female", role: "Academic"   },
  { id: "S-009", name: "Samuel Wanjiku",   jobTitle: "Teacher",             department: "Languages",      email: "s.wanjiku@atlas.ac",  phone: "+254 700 001 009", joiningDate: "18 Feb 2019", status: "On Leave",  gender: "Male",   role: "Academic"   },
  { id: "S-010", name: "Emily Achieng",    jobTitle: "Teacher",             department: "Mathematics",    email: "e.achieng@atlas.ac",  phone: "+254 700 001 010", joiningDate: "25 Aug 2018", status: "Active",    gender: "Female", role: "Academic"   },
  { id: "S-011", name: "Michael Otieno",   jobTitle: "Teacher",             department: "Sciences",       email: "m.otieno2@atlas.ac",  phone: "+254 700 001 011", joiningDate: "03 Dec 2017", status: "Probation", gender: "Male",   role: "Academic"   },
  { id: "S-012", name: "Sophia Adhiambo",  jobTitle: "Teacher",             department: "Humanities",     email: "s.adhiambo@atlas.ac", phone: "+254 700 001 012", joiningDate: "14 Apr 2020", status: "Active",    gender: "Female", role: "Academic"   },
  { id: "S-013", name: "Ruth Kariuki",     jobTitle: "Finance Officer",     department: "Finance",        email: "r.kariuki@atlas.ac",  phone: "+254 700 001 013", joiningDate: "08 Jun 2015", status: "Active",    gender: "Female", role: "Finance"    },
  { id: "S-014", name: "Dennis Mutua",     jobTitle: "Finance Assistant",   department: "Finance",        email: "d.mutua@atlas.ac",    phone: "+254 700 001 014", joiningDate: "19 Jan 2022", status: "Active",    gender: "Male",   role: "Finance"    },
  { id: "S-015", name: "Patricia Oloo",    jobTitle: "Librarian",           department: "Library",        email: "p.oloo@atlas.ac",     phone: "+254 700 001 015", joiningDate: "01 Apr 2014", status: "Active",    gender: "Female", role: "Library"    },
  { id: "S-016", name: "Kevin Barasa",     jobTitle: "Library Assistant",   department: "Library",        email: "k.barasa@atlas.ac",   phone: "+254 700 001 016", joiningDate: "15 Sep 2023", status: "Active",    gender: "Male",   role: "Library"    },
  { id: "S-017", name: "Winnie Chege",     jobTitle: "School Nurse",        department: "Medical",        email: "w.chege@atlas.ac",    phone: "+254 700 001 017", joiningDate: "20 Feb 2019", status: "Active",    gender: "Female", role: "Medical"    },
  { id: "S-018", name: "Allan Gitau",      jobTitle: "IT Administrator",    department: "IT",             email: "a.gitau@atlas.ac",    phone: "+254 700 001 018", joiningDate: "11 Mar 2021", status: "Active",    gender: "Male",   role: "Admin"      },
  { id: "S-019", name: "Joyce Wambui",     jobTitle: "Receptionist",        department: "Administration", email: "j.wambui@atlas.ac",   phone: "+254 700 001 019", joiningDate: "07 Aug 2020", status: "Active",    gender: "Female", role: "Operations" },
  { id: "S-020", name: "Moses Kimani",     jobTitle: "Security Officer",    department: "Security",       email: "m.kimani@atlas.ac",   phone: "+254 700 001 020", joiningDate: "03 Jan 2018", status: "Active",    gender: "Male",   role: "Operations" },
  { id: "S-021", name: "Caroline Nduta",   jobTitle: "Caretaker",           department: "Operations",     email: "c.nduta@atlas.ac",    phone: "+254 700 001 021", joiningDate: "28 Nov 2016", status: "Active",    gender: "Female", role: "Operations" },
  { id: "S-022", name: "Brian Odhiambo",   jobTitle: "Teacher",             department: "Arts",           email: "b.odhiambo@atlas.ac", phone: "+254 700 001 022", joiningDate: "06 Sep 2022", status: "Probation", gender: "Male",   role: "Academic"   },
];

// ─── Audit log ────────────────────────────────────────────────────────────────

type LogEntry = {
  ts: string;
  id: string;
  name: string;
  action: string;
  module: Module;
  ip: string;
};

const auditLog: LogEntry[] = [
  { ts: "25 Apr 2026, 09:14", id: "S-018", name: "Allan Gitau",     action: "Updated permissions for Academic role",          module: "Staff",      ip: "192.168.1.42" },
  { ts: "25 Apr 2026, 08:51", id: "S-001", name: "Margaret Otieno", action: "Registered new staff: Brian Odhiambo",           module: "Staff",      ip: "192.168.1.10" },
  { ts: "25 Apr 2026, 08:30", id: "S-013", name: "Ruth Kariuki",    action: "Posted fee payment for student #1406",           module: "Finance",    ip: "192.168.1.55" },
  { ts: "24 Apr 2026, 16:45", id: "S-003", name: "Jacob Owino",     action: "Updated exam results — Physics Class 10 Blue",   module: "Students",   ip: "192.168.1.33" },
  { ts: "24 Apr 2026, 15:20", id: "S-015", name: "Patricia Oloo",   action: "Checked out book BK-401 to student #1688",       module: "Library",    ip: "192.168.1.61" },
  { ts: "24 Apr 2026, 14:08", id: "S-004", name: "Aisha Kamau",     action: "Marked attendance — Class 9 Green",              module: "Attendance", ip: "192.168.1.28" },
  { ts: "24 Apr 2026, 11:33", id: "S-018", name: "Allan Gitau",     action: "Reset password for staff S-009",                 module: "Staff",      ip: "192.168.1.42" },
  { ts: "24 Apr 2026, 10:05", id: "S-002", name: "Bernard Wachira", action: "Generated Term 2 academic report",               module: "Reports",    ip: "192.168.1.11" },
  { ts: "23 Apr 2026, 17:00", id: "S-005", name: "Noah Kiptoo",     action: "Added assignment — Algebra Worksheet",           module: "Students",   ip: "192.168.1.35" },
  { ts: "23 Apr 2026, 14:22", id: "S-013", name: "Ruth Kariuki",    action: "Sent overdue fee notice to 3 students",          module: "Finance",    ip: "192.168.1.55" },
  { ts: "23 Apr 2026, 12:15", id: "S-001", name: "Margaret Otieno", action: "Updated school settings — Term dates",           module: "Settings",   ip: "192.168.1.10" },
  { ts: "22 Apr 2026, 09:48", id: "S-017", name: "Winnie Chege",    action: "Added health note for student #1732",            module: "Students",   ip: "192.168.1.70" },
  { ts: "22 Apr 2026, 08:22", id: "S-010", name: "Emily Achieng",   action: "Posted assignment scores — Geometry Class 8",    module: "Students",   ip: "192.168.1.39" },
  { ts: "21 Apr 2026, 16:10", id: "S-014", name: "Dennis Mutua",    action: "Reconciled term fee ledger",                     module: "Finance",    ip: "192.168.1.56" },
  { ts: "21 Apr 2026, 11:04", id: "S-015", name: "Patricia Oloo",   action: "Marked book BK-188 as overdue",                  module: "Library",    ip: "192.168.1.61" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_TONE: Record<Status, "good" | "warn" | "neutral"> = {
  Active: "good",
  "On Leave": "warn",
  Probation: "neutral",
};

const INITIALS_COLORS = [
  { bg: "#FFE8BE", text: "#427AB5" },
  { bg: "#FFE8BE", text: "#406AAF" },
  { bg: "#FFE8BE", text: "#427AB5" },
  { bg: "#FFE8BE", text: "#406AAF" },
  { bg: "#FFE8BE", text: "#406AAF" },
];

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}
function avatarColor(id: string) {
  const n = parseInt(id.replace(/\D/g, ""), 10) || 0;
  return INITIALS_COLORS[n % INITIALS_COLORS.length];
}
function yearsOfService(joiningDate: string) {
  const year = parseInt(joiningDate.split(" ").pop() ?? "2026", 10);
  return 2026 - year;
}

// ─── Access cell ──────────────────────────────────────────────────────────────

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

// ─── Sidebar bio ──────────────────────────────────────────────────────────────

function StaffBio({ member }: { member: StaffRow }) {
  const color = avatarColor(member.id);
  const roleConf = ROLE_PERMISSIONS[member.role];

  return (
    <SketchCard className="bg-white border border-zinc-200/70">
      {/* Avatar + identity */}
      <div className="flex flex-col items-center text-center pb-5 border-b border-zinc-100">
        <div
          className="h-20 w-20 rounded-2xl flex items-center justify-center mb-3 shrink-0"
          style={{ backgroundColor: color.bg }}
        >
          <span className="atlas-font text-2xl font-black" style={{ color: color.text }}>
            {initials(member.name)}
          </span>
        </div>
        <h2 className="atlas-font text-xl font-black text-[#1A1020] leading-tight">
          {member.name}
        </h2>
        <p className="body-font text-sm text-zinc-500 mt-0.5">{member.jobTitle}</p>
        <div className="flex items-center gap-2 mt-3 flex-wrap justify-center">
          <SketchPill tone={STATUS_TONE[member.status]}>{member.status}</SketchPill>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 body-font text-xs font-medium"
            style={{ backgroundColor: `${roleConf.color}18`, color: roleConf.color }}
          >
            <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: roleConf.color }} />
            {member.role}
          </span>
        </div>
      </div>

      {/* Info rows */}
      <div className="pt-4 space-y-3">
        {[
          { Icon: ShieldCheck, label: "Staff ID",   value: member.id         },
          { Icon: Building2,   label: "Department", value: member.department  },
          { Icon: Mail,        label: "Email",      value: member.email       },
          { Icon: Phone,       label: "Phone",      value: member.phone       },
          { Icon: Calendar,    label: "Joined",     value: member.joiningDate },
          { Icon: Users,       label: "Gender",     value: member.gender      },
        ].map(({ Icon, label, value }) => (
          <div key={label} className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-zinc-50 flex items-center justify-center shrink-0">
              <Icon size={12} className="text-zinc-400" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="body-font text-[10px] text-zinc-400 leading-tight">{label}</p>
              <p className="body-font text-xs font-medium text-[#1A1020] leading-tight truncate">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="mt-5 pt-4 border-t border-zinc-100 space-y-2">
        <button className="w-full rounded-xl bg-[#1A1020] py-2.5 body-font text-xs font-semibold text-white hover:opacity-80 transition-opacity">
          Edit Profile
        </button>
        <button className="w-full rounded-xl border border-zinc-200 py-2.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors">
          Reset Password
        </button>
        {member.status === "Active" ? (
          <button className="w-full rounded-xl border border-rose-200 py-2.5 body-font text-xs font-semibold text-rose-500 hover:bg-rose-50 transition-colors">
            Deactivate
          </button>
        ) : (
          <button className="w-full rounded-xl border border-emerald-200 py-2.5 body-font text-xs font-semibold text-emerald-600 hover:bg-emerald-50 transition-colors">
            Activate
          </button>
        )}
      </div>
    </SketchCard>
  );
}

// ─── Profile tab ──────────────────────────────────────────────────────────────

function ProfileTab({ member }: { member: StaffRow }) {
  const yrs = yearsOfService(member.joiningDate);
  const roleConf = ROLE_PERMISSIONS[member.role];

  return (
    <div className="space-y-4">
      {/* Stat strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Years of Service", value: `${yrs} yr${yrs !== 1 ? "s" : ""}`, color: "#406AAF" },
          { label: "Department",       value: member.department,                    color: "#427AB5" },
          { label: "Status",           value: member.status,                        color: member.status === "Active" ? "#427AB5" : "#406AAF" },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl bg-white border border-zinc-200/70 p-4">
            <div className="flex items-center gap-1.5 mb-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
              <p className="body-font text-xs text-zinc-400">{s.label}</p>
            </div>
            <p className="atlas-font text-xl font-black text-[#1A1020]">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Detail cards */}
      <div className="grid gap-4 lg:grid-cols-2">
        <SketchCard className="bg-white border border-zinc-200/70">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
              Employment Details
            </h3>
          </div>
          <div className="space-y-4">
            {[
              { Icon: ShieldCheck, label: "Staff ID",     value: member.id,         colored: false },
              { Icon: Briefcase,   label: "Job Title",    value: member.jobTitle,    colored: false },
              { Icon: Building2,   label: "Department",   value: member.department,  colored: false },
              { Icon: Calendar,    label: "Joining Date", value: member.joiningDate, colored: false },
              { Icon: ShieldCheck, label: "System Role",  value: member.role,        colored: true  },
            ].map(({ Icon, label, value, colored }) => (
              <div key={label} className="flex items-center justify-between gap-3 body-font text-sm">
                <div className="flex items-center gap-2 text-zinc-400 shrink-0">
                  <Icon size={13} />
                  <span className="text-xs">{label}</span>
                </div>
                {colored ? (
                  <span className="text-xs font-semibold" style={{ color: roleConf.color }}>
                    {value}
                  </span>
                ) : (
                  <span className="text-xs font-medium text-[#1A1020]">{value}</span>
                )}
              </div>
            ))}
          </div>
        </SketchCard>

        <SketchCard className="bg-white border border-zinc-200/70">
          <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020] mb-4">
            Contact Details
          </h3>
          <div className="space-y-4">
            {[
              { Icon: Mail,   label: "Email",   value: member.email },
              { Icon: Phone,  label: "Phone",   value: member.phone },
              { Icon: MapPin, label: "Address", value: "P.O. Box 4021, Nairobi, Kenya" },
            ].map(({ Icon, label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 body-font text-sm">
                <div className="flex items-center gap-2 text-zinc-400 shrink-0">
                  <Icon size={13} />
                  <span className="text-xs">{label}</span>
                </div>
                <span className="text-xs font-medium text-[#1A1020] text-right">{value}</span>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-zinc-100">
            <p className="body-font text-xs text-zinc-400 mb-3">Emergency Contact</p>
            <div className="space-y-2.5">
              {[
                { label: "Name",     value: "Jane Otieno"      },
                { label: "Relation", value: "Spouse"           },
                { label: "Phone",    value: "+254 700 888 001" },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between body-font text-xs">
                  <span className="text-zinc-400">{label}</span>
                  <span className="font-medium text-[#1A1020]">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </SketchCard>
      </div>

      {/* Remarks */}
      <SketchCard className="bg-white border border-zinc-200/70">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
            Remarks & Notes
          </h3>
          <button className="inline-flex items-center gap-1 body-font text-xs font-semibold text-[#406AAF] hover:text-[#1A1020] transition-colors">
            <Pencil size={12} /> Edit
          </button>
        </div>
        <p className="body-font text-sm text-zinc-400 italic">
          No remarks recorded for this staff member.
        </p>
      </SketchCard>
    </div>
  );
}

// ─── Permissions tab ──────────────────────────────────────────────────────────

type OverrideValue = AccessLevel | "role-default";

function PermissionsTab({ member }: { member: StaffRow }) {
  const [selectedRole, setSelectedRole] = useState<PermRole>(member.role);
  const [overrides, setOverrides] = useState<Partial<Record<Module, AccessLevel>>>({});
  const [dirty, setDirty] = useState(false);

  const roleConf = ROLE_PERMISSIONS[selectedRole];
  const fullCount = Object.values(roleConf.access).filter((v) => v === "full").length;
  const readCount = Object.values(roleConf.access).filter((v) => v === "read").length;

  function applyOverride(mod: Module, val: OverrideValue) {
    setDirty(true);
    setOverrides((prev) => {
      const next = { ...prev };
      if (val === "role-default") {
        delete next[mod];
      } else {
        next[mod] = val;
      }
      return next;
    });
  }

  function getEffective(mod: Module): AccessLevel {
    return overrides[mod] ?? roleConf.access[mod];
  }

  function reset() {
    setSelectedRole(member.role);
    setOverrides({});
    setDirty(false);
  }

  return (
    <div className="space-y-4">
      {/* Role selector card */}
      <SketchCard className="bg-white border border-zinc-200/70">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="body-font text-xs text-zinc-400 mb-1.5">Assigned Role</p>
            <div className="flex items-center gap-2.5 mb-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: roleConf.color }}
              />
              <span className="atlas-font font-black text-[#1A1020] text-lg leading-none">
                {selectedRole}
              </span>
              <span
                className="inline-flex rounded-full px-2.5 py-1 body-font text-xs font-medium"
                style={{ backgroundColor: `${roleConf.color}15`, color: roleConf.color }}
              >
                {fullCount} full · {readCount} read
              </span>
            </div>
            <p className="body-font text-xs text-zinc-400 max-w-sm leading-relaxed">
              {roleConf.description}
            </p>
          </div>

          <div className="relative">
            <select
              value={selectedRole}
              onChange={(e) => {
                setSelectedRole(e.target.value as PermRole);
                setOverrides({});
                setDirty(true);
              }}
              className="appearance-none body-font text-sm border border-zinc-200 rounded-xl pl-3 pr-8 py-2 text-zinc-600 bg-white outline-none focus:border-[#406AAF] cursor-pointer transition-colors"
            >
              {PERM_ROLES.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            <ChevronDown
              size={13}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
            />
          </div>
        </div>
      </SketchCard>

      {/* Module access table */}
      <SketchCard className="bg-white border border-zinc-200/70">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
              Module Access
            </h3>
            <p className="body-font text-xs text-zinc-400 mt-0.5">
              Override role defaults per module for this staff member.
            </p>
          </div>
          <div className="flex items-center gap-4 body-font text-xs text-zinc-400">
            <span className="flex items-center gap-1">
              <CheckCircle2 size={11} className="text-emerald-500" /> Full
            </span>
            <span className="flex items-center gap-1">
              <Eye size={11} className="text-amber-400" /> Read
            </span>
            <span className="flex items-center gap-1">
              <MinusCircle size={11} className="text-zinc-300" /> None
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full body-font text-sm" style={{ minWidth: "560px" }}>
            <thead>
              <tr className="text-left text-zinc-400">
                <th className="px-4 py-2.5 font-medium">Module</th>
                <th className="px-4 py-2.5 font-medium text-center">Inherited</th>
                <th className="px-4 py-2.5 font-medium text-center">Override</th>
                <th className="px-4 py-2.5 font-medium text-center">Effective</th>
              </tr>
            </thead>
            <tbody>
              {MODULES.map((mod) => {
                const inherited = roleConf.access[mod];
                const override = overrides[mod];
                const effective = getEffective(mod);
                const isCustom =
                  override !== undefined && override !== inherited;
                const modColor = MODULE_COLORS[mod];

                return (
                  <tr
                    key={mod}
                    className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${modColor}15` }}
                        >
                          <ModuleIcon module={mod} />
                        </div>
                        <span className="font-medium text-[#1A1020] text-xs">{mod}</span>
                        {isCustom && (
                          <span className="body-font text-[10px] text-amber-500 bg-amber-50 rounded-full px-2 py-0.5 leading-none">
                            custom
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center align-middle">
                      <AccessCell level={inherited} />
                    </td>
                    <td className="px-4 py-3 text-center align-middle">
                      <select
                        value={override ?? "role-default"}
                        onChange={(e) =>
                          applyOverride(mod, e.target.value as OverrideValue)
                        }
                        className="body-font text-xs border border-zinc-200 rounded-lg px-2.5 py-1.5 text-zinc-600 bg-white outline-none focus:border-[#406AAF] cursor-pointer transition-colors"
                      >
                        <option value="role-default">— default</option>
                        <option value="full">Full Access</option>
                        <option value="read">Read Only</option>
                        <option value="none">No Access</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-center align-middle">
                      <AccessCell level={effective} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {dirty && (
          <div className="mt-4 flex items-center justify-end gap-2 border-t border-zinc-100 pt-4">
            <button
              onClick={reset}
              className="px-3 py-2 rounded-xl border border-zinc-200 body-font text-xs text-zinc-500 hover:bg-zinc-50 transition-colors"
            >
              Reset
            </button>
            <button className="px-4 py-2 rounded-xl bg-[#1A1020] body-font text-xs font-semibold text-white hover:opacity-80 transition-opacity">
              Save Changes
            </button>
          </div>
        )}
      </SketchCard>
    </div>
  );
}

// ─── Activity tab ─────────────────────────────────────────────────────────────

function ActivityTab({ member }: { member: StaffRow }) {
  const entries = auditLog.filter((e) => e.id === member.id);

  return (
    <SketchCard className="bg-white border border-zinc-200/70">
      <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020] mb-4">
        Activity Log
      </h3>
      {entries.length === 0 ? (
        <p className="body-font text-sm text-zinc-400 py-8 text-center">
          No activity recorded for this staff member.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full body-font text-sm" style={{ minWidth: "560px" }}>
            <thead>
              <tr className="text-left text-zinc-400">
                {["Timestamp", "Action", "Module", "IP Address"].map((col) => (
                  <th key={col} className="px-4 py-2.5 font-medium">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {entries.map((entry, i) => {
                const modColor = MODULE_COLORS[entry.module];
                return (
                  <tr
                    key={i}
                    className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors"
                  >
                    <td className="px-4 py-3 text-zinc-400 text-xs whitespace-nowrap">
                      {entry.ts}
                    </td>
                    <td className="px-4 py-3 text-zinc-500 max-w-xs">
                      {entry.action}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="inline-flex rounded-full px-2.5 py-1 body-font text-xs font-medium"
                        style={{
                          backgroundColor: `${modColor}18`,
                          color: modColor,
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
  );
}

// ─── Documents tab ────────────────────────────────────────────────────────────

const DOCUMENTS = [
  { name: "Employment Contract",   date: "02 Jan 2010", status: "Verified" as const },
  { name: "National ID Copy",      date: "02 Jan 2010", status: "Verified" as const },
  { name: "Academic Certificates", date: "02 Jan 2010", status: "Verified" as const },
  { name: "Police Clearance",      date: "15 Mar 2022", status: "Expired"  as const },
  { name: "Latest Payslip",        date: "01 Apr 2026", status: "On File"  as const },
];

type DocStatus = (typeof DOCUMENTS)[number]["status"];

const DOC_TONE: Record<DocStatus, "good" | "bad" | "neutral"> = {
  Verified: "good",
  Expired:  "bad",
  "On File": "neutral",
};

function DocumentsTab() {
  return (
    <SketchCard className="bg-white border border-zinc-200/70">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
          Documents
        </h3>
        <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors">
          <Upload size={13} /> Upload
        </button>
      </div>

      <div className="divide-y divide-zinc-100">
        {DOCUMENTS.map((doc) => (
          <div
            key={doc.name}
            className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
          >
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-zinc-50 border border-zinc-200 flex items-center justify-center shrink-0">
                <FileText size={14} className="text-zinc-400" />
              </div>
              <div>
                <p className="body-font text-sm font-medium text-[#1A1020] leading-tight">
                  {doc.name}
                </p>
                <p className="body-font text-xs text-zinc-400 mt-0.5">{doc.date}</p>
              </div>
            </div>
            <SketchPill tone={DOC_TONE[doc.status]}>{doc.status}</SketchPill>
          </div>
        ))}
      </div>
    </SketchCard>
  );
}

// ─── Page shell ───────────────────────────────────────────────────────────────

const TABS = ["Profile", "Permissions", "Activity", "Documents"] as const;
type Tab = (typeof TABS)[number];

export default function StaffDetailSketch({ id }: { id: string }) {
  const [activeTab, setActiveTab] = useState<Tab>("Profile");
  const member = staff.find((s) => s.id === id) ?? staff[0];

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <Link
        href="/staff"
        className="inline-flex items-center gap-1.5 body-font text-sm text-zinc-400 hover:text-[#1A1020] transition-colors"
      >
        <ChevronLeft size={15} />
        Back to Staff
      </Link>

      <div className="grid gap-4 xl:items-start xl:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="min-w-0 xl:sticky xl:top-6 xl:self-start">
          <StaffBio member={member} />
        </aside>

        <section className="min-w-0 space-y-4">
          <div className="flex items-center gap-1 bg-zinc-50 border border-zinc-200/70 rounded-2xl p-1 w-fit overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`whitespace-nowrap shrink-0 px-4 py-2 rounded-xl text-sm font-medium body-font transition-all ${
                  activeTab === tab
                    ? "bg-white text-[#1A1020] shadow-sm"
                    : "text-zinc-400 hover:text-zinc-600"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {activeTab === "Profile"     && <ProfileTab     member={member} />}
          {activeTab === "Permissions" && <PermissionsTab member={member} />}
          {activeTab === "Activity"    && <ActivityTab    member={member} />}
          {activeTab === "Documents"   && <DocumentsTab />}
        </section>
      </div>
    </div>
  );
}
