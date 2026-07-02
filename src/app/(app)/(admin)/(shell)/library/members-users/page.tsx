"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CircleAlert,
  Search,
  UserCog,
  UserRoundCheck,
  Users,
  X,
} from "lucide-react";
import AcademicsStatusBadge from "@/components/admin/academics/shared/AcademicsStatusBadge";

type MemberStatus = "Active" | "Warning" | "Blocked";

type StudentRow = {
  id: string;
  name: string;
  class: string;
  limit: number;
  borrowed: number;
  overdue: number;
  status: MemberStatus;
};

type TeacherRow = {
  id: string;
  name: string;
  department: string;
  limit: number;
  borrowed: number;
  overdue: number;
  status: MemberStatus;
  cardNumber?: string;
  gender?: string;
};

type StaffRow = {
  id: string;
  name: string;
  role: string;
  limit: number;
  borrowed: number;
  overdue: number;
  status: MemberStatus;
};

const studentsData: StudentRow[] = [
  {
    id: "STU-201",
    name: "Ariella Uwase",
    class: "S1 A",
    limit: 2,
    borrowed: 2,
    overdue: 0,
    status: "Active",
  },
  {
    id: "STU-510",
    name: "Diane Mukantwari",
    class: "S5 MCE",
    limit: 3,
    borrowed: 3,
    overdue: 1,
    status: "Warning",
  },
  {
    id: "STU-512",
    name: "Fatuma Niyonsaba",
    class: "S5 MCE",
    limit: 3,
    borrowed: 3,
    overdue: 2,
    status: "Blocked",
  },
  {
    id: "STU-118",
    name: "Nadine Ishimwe",
    class: "S2 B",
    limit: 2,
    borrowed: 1,
    overdue: 0,
    status: "Active",
  },
  {
    id: "STU-333",
    name: "Divine Uwingabire",
    class: "S1 C",
    limit: 2,
    borrowed: 2,
    overdue: 0,
    status: "Active",
  },
  {
    id: "STU-402",
    name: "Habimana Joel",
    class: "P4",
    limit: 1,
    borrowed: 0,
    overdue: 0,
    status: "Active",
  },
  {
    id: "STU-044",
    name: "Aime Tuyishime",
    class: "P6",
    limit: 1,
    borrowed: 1,
    overdue: 0,
    status: "Active",
  },
  {
    id: "STU-492",
    name: "Yvette Uwimana",
    class: "S4 PCB",
    limit: 3,
    borrowed: 2,
    overdue: 1,
    status: "Warning",
  },
  {
    id: "STU-225",
    name: "Eric Nsengiyumva",
    class: "S3 A",
    limit: 2,
    borrowed: 2,
    overdue: 1,
    status: "Warning",
  },
  {
    id: "STU-481",
    name: "Rita Iradukunda",
    class: "S1 B",
    limit: 2,
    borrowed: 2,
    overdue: 2,
    status: "Blocked",
  },
  {
    id: "STU-605",
    name: "Prince Ndayambaje",
    class: "S3 B",
    limit: 2,
    borrowed: 1,
    overdue: 0,
    status: "Active",
  },
  {
    id: "STU-555",
    name: "Dorcas Nyirahabimana",
    class: "S6 MPC",
    limit: 3,
    borrowed: 1,
    overdue: 0,
    status: "Active",
  },
  {
    id: "STU-047",
    name: "Meddy Nkurunziza",
    class: "P5",
    limit: 1,
    borrowed: 0,
    overdue: 0,
    status: "Active",
  },
  {
    id: "STU-388",
    name: "Ange Ineza",
    class: "S2 A",
    limit: 2,
    borrowed: 1,
    overdue: 0,
    status: "Active",
  },
  {
    id: "STU-074",
    name: "Olive Mukamugema",
    class: "P4",
    limit: 1,
    borrowed: 1,
    overdue: 0,
    status: "Active",
  },
  {
    id: "STU-016",
    name: "Blaise Hakizimana",
    class: "P3",
    limit: 1,
    borrowed: 1,
    overdue: 0,
    status: "Active",
  },
  {
    id: "STU-270",
    name: "Gloria Mutoni",
    class: "S5 MCE",
    limit: 3,
    borrowed: 1,
    overdue: 0,
    status: "Active",
  },
  {
    id: "STU-177",
    name: "Kevin Mugisha",
    class: "P4",
    limit: 1,
    borrowed: 0,
    overdue: 0,
    status: "Active",
  },
];

const teachersData: TeacherRow[] = [
  {
    id: "TCH-001",
    name: "Alice Mukarugwiza",
    department: "Religious Studies",
    limit: 6,
    borrowed: 3,
    overdue: 1,
    status: "Warning",
  },
  {
    id: "TCH-002",
    name: "Samuel Ndayisenga",
    department: "Languages",
    limit: 6,
    borrowed: 4,
    overdue: 0,
    status: "Active",
  },
  {
    id: "TCH-004",
    name: "Jean Claude Nshimiyimana",
    department: "Humanities",
    limit: 6,
    borrowed: 2,
    overdue: 0,
    status: "Active",
  },
  {
    id: "TCH-006",
    name: "Clarisse Mukamana",
    department: "Sciences",
    limit: 6,
    borrowed: 1,
    overdue: 0,
    status: "Active",
  },
  {
    id: "TCH-010",
    name: "Emile Rukundo",
    department: "Languages",
    limit: 6,
    borrowed: 2,
    overdue: 1,
    status: "Warning",
  },
  {
    id: "TCH-013",
    name: "Pascal Habimana",
    department: "Mathematics",
    limit: 6,
    borrowed: 3,
    overdue: 1,
    status: "Warning",
  },
  {
    id: "TCH-017",
    name: "Didier Niyibizi",
    department: "Geography",
    limit: 6,
    borrowed: 1,
    overdue: 0,
    status: "Active",
  },
];

const staffData: StaffRow[] = [
  {
    id: "STF-015",
    name: "Patricia Oloo",
    role: "Librarian",
    limit: 8,
    borrowed: 2,
    overdue: 0,
    status: "Active",
  },
  {
    id: "STF-003",
    name: "Emmanuel Bizimana",
    role: "Admin",
    limit: 5,
    borrowed: 1,
    overdue: 0,
    status: "Active",
  },
];

function statusTone(s: MemberStatus) {
  if (s === "Active") return "success" as const;
  if (s === "Warning") return "warning" as const;
  return "danger" as const;
}

function BorrowBar({ borrowed, limit }: { borrowed: number; limit: number }) {
  const pct =
    limit > 0 ? Math.min(100, Math.round((borrowed / limit) * 100)) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-14 rounded-full bg-zinc-100">
        <div
          className={`h-1.5 rounded-full ${pct === 100 ? "bg-amber-400" : "bg-[#406AAF]"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="body-font text-xs text-zinc-600">
        {borrowed}/{limit}
      </span>
    </div>
  );
}

const TABS = [
  { key: "students" as const, label: "Students" },
  { key: "teachers" as const, label: "Teachers" },
  { key: "staff" as const, label: "Staff" },
];

export default function LibraryMembersUsersPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"students" | "teachers" | "staff">("students");

  const [studentInput, setStudentInput] = useState("");
  const [studentSelected, setStudentSelected] = useState<StudentRow | null>(
    null,
  );
  const [studentDropdown, setStudentDropdown] = useState(false);
  const [studentStatus, setStudentStatus] = useState<"All" | MemberStatus>(
    "All",
  );
  const [studentClass, setStudentClass] = useState<"All" | string>("All");
  const [studentClassInput, setStudentClassInput] = useState("");
  const [studentClassDropdown, setStudentClassDropdown] = useState(false);

  const [teacherInput, setTeacherInput] = useState("");
  const [teacherSelected, setTeacherSelected] = useState<TeacherRow | null>(
    null,
  );
  const [teacherDropdown, setTeacherDropdown] = useState(false);
  const [teacherStatus, setTeacherStatus] = useState<"All" | MemberStatus>(
    "All",
  );
  const [teacherDepartment, setTeacherDepartment] = useState<"All" | string>(
    "All",
  );

  const [staffInput, setStaffInput] = useState("");
  const [staffSelected, setStaffSelected] = useState<StaffRow | null>(null);
  const [staffDropdown, setStaffDropdown] = useState(false);

  const studentSuggestions = useMemo(() => {
    const q = studentInput.trim().toLowerCase();
    if (!q || studentSelected) return [];
    return studentsData
      .filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.id.toLowerCase().includes(q) ||
          m.class.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [studentInput, studentSelected]);

  const filteredStudents = useMemo(() => {
    if (studentSelected) return [studentSelected];
    const q = studentInput.trim().toLowerCase();
    return studentsData.filter((m) => {
      const matchQ =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.class.toLowerCase().includes(q);
      const matchS = studentStatus === "All" || m.status === studentStatus;
      const matchC = studentClass === "All" || m.class === studentClass;
      return matchQ && matchS && matchC;
    });
  }, [studentInput, studentSelected, studentStatus, studentClass]);

  const teacherSuggestions = useMemo(() => {
    const q = teacherInput.trim().toLowerCase();
    if (!q || teacherSelected) return [];
    return teachersData
      .filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.id.toLowerCase().includes(q) ||
          m.department.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [teacherInput, teacherSelected]);

  const filteredTeachers = useMemo(() => {
    if (teacherSelected) return [teacherSelected];
    const q = teacherInput.trim().toLowerCase();
    return teachersData.filter((m) => {
      const matchQ =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.department.toLowerCase().includes(q);
      const matchS = teacherStatus === "All" || m.status === teacherStatus;
      const matchD =
        teacherDepartment === "All" || m.department === teacherDepartment;
      return matchQ && matchS && matchD;
    });
  }, [teacherInput, teacherSelected, teacherStatus, teacherDepartment]);

  const studentClassOptions = useMemo(
    () => [...new Set(studentsData.map((m) => m.class))].sort(),
    [],
  );
  const filteredStudentClassOptions = useMemo(() => {
    const q = studentClassInput.trim().toLowerCase();
    if (!q) return studentClassOptions;
    return studentClassOptions.filter((c) => c.toLowerCase().includes(q));
  }, [studentClassInput, studentClassOptions]);
  const teacherDepartmentOptions = useMemo(
    () => [...new Set(teachersData.map((m) => m.department))].sort(),
    [],
  );

  const staffSuggestions = useMemo(() => {
    const q = staffInput.trim().toLowerCase();
    if (!q || staffSelected) return [];
    return staffData
      .filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.id.toLowerCase().includes(q) ||
          m.role.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [staffInput, staffSelected]);

  const filteredStaff = useMemo(() => {
    if (staffSelected) return [staffSelected];
    const q = staffInput.trim().toLowerCase();
    return staffData.filter(
      (m) =>
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q),
    );
  }, [staffInput, staffSelected]);

  const all = [...studentsData, ...teachersData, ...staffData];
  const stats = {
    students: studentsData.length,
    teachers: teachersData.length,
    warning: all.filter((m) => m.status === "Warning").length,
    blocked: all.filter((m) => m.status === "Blocked").length,
  };

  const tabCount = {
    students: studentsData.length,
    teachers: teachersData.length,
    staff: staffData.length,
  };

  const openCirculationForMember = (args: {
    memberId: string;
    memberType: "student" | "teacher";
    classOrDept: string;
  }) => {
    const params = new URLSearchParams({
      memberId: args.memberId,
      memberType: args.memberType,
      class: args.classOrDept,
    });
    router.push(`/library/circulation?${params.toString()}`);
  };

  return (
    <div className="space-y-5">
      <section>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">
          Members &amp; Users
        </h1>
        <p className="mt-2 body-font text-sm text-zinc-500">
          Manage borrower profiles, limits, and eligibility for students,
          teachers, and staff.
        </p>
      </section>

      {/* Stat cards */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Students",
            value: stats.students,
            note: "Registered student borrowers",
            icon: Users,
          },
          {
            label: "Teachers",
            value: stats.teachers,
            note: "Registered teacher borrowers",
            icon: UserRoundCheck,
          },
          {
            label: "On Warning",
            value: stats.warning,
            note: "Overdue follow-up needed",
            icon: CircleAlert,
          },
          {
            label: "Blocked",
            value: stats.blocked,
            note: "Borrowing restricted",
            icon: UserCog,
          },
        ].map((item) => (
          <div key={item.label} className="bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="body-font text-xs text-zinc-400">{item.label}</p>
              <item.icon size={14} className="text-[#406AAF]" />
            </div>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
              {item.value}
            </p>
            <p className="body-font mt-1 text-xs text-zinc-500">{item.note}</p>
          </div>
        ))}
      </section>

      {/* Directory */}
      <div className="rounded-2xl border border-zinc-200/70 bg-white">
        {/* Tab bar */}
        <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 pt-4">
          <div className="flex items-center gap-0.5">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 pb-3 body-font text-xs font-semibold transition-colors ${
                  tab === t.key
                    ? "border-[#406AAF] text-[#406AAF]"
                    : "border-transparent text-zinc-500 hover:text-[#1A1020]"
                }`}
              >
                {t.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    tab === t.key
                      ? "bg-[#EEF4FB] text-[#406AAF]"
                      : "bg-zinc-100 text-zinc-500"
                  }`}
                >
                  {tabCount[t.key]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Students ── */}
        {tab === "students" && (
          <>
            <div className="flex flex-wrap items-center gap-2 border-b border-zinc-100 bg-[#F8FAFD] px-5 py-3">
              <div className="relative min-w-0 flex-1">
                <Search
                  size={12}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  value={studentInput}
                  onChange={(e) => {
                    setStudentInput(e.target.value);
                    setStudentSelected(null);
                    setStudentDropdown(true);
                  }}
                  onFocus={() => {
                    if (studentInput.trim()) setStudentDropdown(true);
                  }}
                  onBlur={() =>
                    setTimeout(() => setStudentDropdown(false), 150)
                  }
                  placeholder="Search name, ID, or class…"
                  className="w-full rounded-lg border border-zinc-200 bg-white py-1.5 pl-7 pr-7 body-font text-xs text-zinc-700 outline-none focus:border-[#406AAF]"
                />
                {studentSelected ? (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      setStudentSelected(null);
                      setStudentInput("");
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 transition-colors hover:text-zinc-700"
                  >
                    <X size={12} />
                  </button>
                ) : null}
                {studentDropdown && studentSuggestions.length > 0 ? (
                  <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg">
                    {studentSuggestions.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onMouseDown={() => {
                          setStudentSelected(m);
                          setStudentInput(m.name);
                          setStudentDropdown(false);
                        }}
                        className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-zinc-50"
                      >
                        <div>
                          <p className="body-font text-xs font-semibold text-[#1A1020]">
                            {m.name}
                          </p>
                          <p className="body-font text-[11px] text-zinc-400">
                            {m.id} · {m.class}
                          </p>
                        </div>
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            m.status === "Active"
                              ? "bg-emerald-500"
                              : m.status === "Warning"
                                ? "bg-amber-400"
                                : "bg-rose-500"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              <select
                value={studentStatus}
                onChange={(e) =>
                  setStudentStatus(e.target.value as "All" | MemberStatus)
                }
                className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs text-zinc-700 outline-none"
              >
                <option value="All">All Status</option>
                <option value="Active">Active</option>
                <option value="Warning">Warning</option>
                <option value="Blocked">Blocked</option>
              </select>
              <div className="relative w-44">
                <input
                  value={
                    studentClass === "All" ? studentClassInput : studentClass
                  }
                  onChange={(e) => {
                    setStudentClassInput(e.target.value);
                    setStudentClass("All");
                    setStudentClassDropdown(true);
                  }}
                  onFocus={() => setStudentClassDropdown(true)}
                  onBlur={() =>
                    setTimeout(() => setStudentClassDropdown(false), 150)
                  }
                  placeholder="Search class..."
                  className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs text-zinc-700 outline-none focus:border-[#406AAF]"
                />
                {studentClassDropdown ? (
                  <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-48 overflow-y-auto rounded-lg border border-zinc-200 bg-white shadow-lg">
                    <button
                      type="button"
                      onMouseDown={() => {
                        setStudentClass("All");
                        setStudentClassInput("");
                        setStudentClassDropdown(false);
                      }}
                      className="w-full px-3 py-2 text-left body-font text-xs text-zinc-600 hover:bg-zinc-50"
                    >
                      All Classes
                    </button>
                    {filteredStudentClassOptions.map((className) => (
                      <button
                        key={className}
                        type="button"
                        onMouseDown={() => {
                          setStudentClass(className);
                          setStudentClassInput(className);
                          setStudentClassDropdown(false);
                        }}
                        className="w-full px-3 py-2 text-left body-font text-xs text-zinc-700 hover:bg-zinc-50"
                      >
                        {className}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => {
                  setStudentInput("");
                  setStudentSelected(null);
                  setStudentStatus("All");
                  setStudentClass("All");
                  setStudentClassInput("");
                }}
                className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs font-semibold text-[#406AAF] transition-colors hover:bg-[#EEF4FB]"
              >
                Clear Filters
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-180 body-font text-xs">
                <thead>
                  <tr className="text-left text-zinc-400">
                    {[
                      "Student ID",
                      "Name",
                      "Class",
                      "Books Borrowed",
                      "Overdue",
                      "Status",
                    ].map((h) => (
                      <th key={h} className="px-4 py-3 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() =>
                        openCirculationForMember({
                          memberId: row.id,
                          memberType: "student",
                          classOrDept: row.class,
                        })
                      }
                      className="cursor-pointer border-t border-zinc-100 text-[#1A1020] transition-colors hover:bg-zinc-50"
                    >
                      <td className="px-4 py-3 font-semibold text-zinc-400">
                        {row.id}
                      </td>
                      <td className="px-4 py-3 font-medium">{row.name}</td>
                      <td className="px-4 py-3 text-zinc-600">{row.class}</td>
                      <td className="px-4 py-3">
                        <BorrowBar borrowed={row.borrowed} limit={row.limit} />
                      </td>
                      <td className="px-4 py-3">
                        {row.overdue > 0 ? (
                          <span className="font-semibold text-rose-600">
                            {row.overdue}
                          </span>
                        ) : (
                          <span className="text-zinc-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <AcademicsStatusBadge tone={statusTone(row.status)}>
                          {row.status}
                        </AcademicsStatusBadge>
                      </td>
                    </tr>
                  ))}
                  {filteredStudents.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-zinc-400"
                      >
                        No students match this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ── Teachers ── */}
        {tab === "teachers" && (
          <>
            <div className="flex flex-wrap items-center gap-2 border-b border-zinc-100 bg-[#F8FAFD] px-5 py-3">
              <div className="relative min-w-0 flex-1">
                <Search
                  size={12}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  value={teacherInput}
                  onChange={(e) => {
                    setTeacherInput(e.target.value);
                    setTeacherSelected(null);
                    setTeacherDropdown(true);
                  }}
                  onFocus={() => {
                    if (teacherInput.trim()) setTeacherDropdown(true);
                  }}
                  onBlur={() =>
                    setTimeout(() => setTeacherDropdown(false), 150)
                  }
                  placeholder="Search name, ID, or department…"
                  className="w-full rounded-lg border border-zinc-200 bg-white py-1.5 pl-7 pr-7 body-font text-xs text-zinc-700 outline-none focus:border-[#406AAF]"
                />
                {teacherSelected ? (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      setTeacherSelected(null);
                      setTeacherInput("");
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 transition-colors hover:text-zinc-700"
                  >
                    <X size={12} />
                  </button>
                ) : null}
                {teacherDropdown && teacherSuggestions.length > 0 ? (
                  <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg">
                    {teacherSuggestions.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onMouseDown={() => {
                          setTeacherSelected(m);
                          setTeacherInput(m.name);
                          setTeacherDropdown(false);
                        }}
                        className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-zinc-50"
                      >
                        <div>
                          <p className="body-font text-xs font-semibold text-[#1A1020]">
                            {m.name}
                          </p>
                          <p className="body-font text-[11px] text-zinc-400">
                            {m.id} · {m.department}
                          </p>
                        </div>
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            m.status === "Active"
                              ? "bg-emerald-500"
                              : m.status === "Warning"
                                ? "bg-amber-400"
                                : "bg-rose-500"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              <select
                value={teacherStatus}
                onChange={(e) =>
                  setTeacherStatus(e.target.value as "All" | MemberStatus)
                }
                className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs text-zinc-700 outline-none"
              >
                <option value="All">All Status</option>
                <option value="Active">Active</option>
                <option value="Warning">Warning</option>
                <option value="Blocked">Blocked</option>
              </select>
              <select
                value={teacherDepartment}
                onChange={(e) => setTeacherDepartment(e.target.value)}
                className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs text-zinc-700 outline-none"
              >
                <option value="All">All Departments</option>
                {teacherDepartmentOptions.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  setTeacherInput("");
                  setTeacherSelected(null);
                  setTeacherStatus("All");
                  setTeacherDepartment("All");
                }}
                className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs font-semibold text-[#406AAF] transition-colors hover:bg-[#EEF4FB]"
              >
                Clear Filters
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-180 body-font text-xs">
                <thead>
                  <tr className="text-left text-zinc-400">
                    {[
                      "Teacher ID",
                      "Name",
                      "Department",
                      "Books Borrowed",
                      "Overdue",
                      "Status",
                    ].map((h) => (
                      <th key={h} className="px-4 py-3 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredTeachers.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() =>
                        openCirculationForMember({
                          memberId: row.id,
                          memberType: "teacher",
                          classOrDept: row.department,
                        })
                      }
                      className="cursor-pointer border-t border-zinc-100 text-[#1A1020] transition-colors hover:bg-zinc-50"
                    >
                      <td className="px-4 py-3 font-semibold text-zinc-400">
                        {row.id}
                      </td>
                      <td className="px-4 py-3 font-medium">{row.name}</td>
                      <td className="px-4 py-3 text-zinc-600">
                        {row.department}
                      </td>
                      <td className="px-4 py-3">
                        <BorrowBar borrowed={row.borrowed} limit={row.limit} />
                      </td>
                      <td className="px-4 py-3">
                        {row.overdue > 0 ? (
                          <span className="font-semibold text-rose-600">
                            {row.overdue}
                          </span>
                        ) : (
                          <span className="text-zinc-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <AcademicsStatusBadge tone={statusTone(row.status)}>
                          {row.status}
                        </AcademicsStatusBadge>
                      </td>
                    </tr>
                  ))}
                  {filteredTeachers.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-zinc-400"
                      >
                        No teachers match this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ── Staff ── */}
        {tab === "staff" && (
          <>
            <div className="flex flex-wrap items-center gap-2 border-b border-zinc-100 bg-[#F8FAFD] px-5 py-3">
              <div className="relative min-w-0 flex-1">
                <Search
                  size={12}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  value={staffInput}
                  onChange={(e) => {
                    setStaffInput(e.target.value);
                    setStaffSelected(null);
                    setStaffDropdown(true);
                  }}
                  onFocus={() => {
                    if (staffInput.trim()) setStaffDropdown(true);
                  }}
                  onBlur={() => setTimeout(() => setStaffDropdown(false), 150)}
                  placeholder="Search name, ID, or role…"
                  className="w-full rounded-lg border border-zinc-200 bg-white py-1.5 pl-7 pr-7 body-font text-xs text-zinc-700 outline-none focus:border-[#406AAF]"
                />
                {staffSelected ? (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      setStaffSelected(null);
                      setStaffInput("");
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 transition-colors hover:text-zinc-700"
                  >
                    <X size={12} />
                  </button>
                ) : null}
                {staffDropdown && staffSuggestions.length > 0 ? (
                  <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg">
                    {staffSuggestions.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onMouseDown={() => {
                          setStaffSelected(m);
                          setStaffInput(m.name);
                          setStaffDropdown(false);
                        }}
                        className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-zinc-50"
                      >
                        <div>
                          <p className="body-font text-xs font-semibold text-[#1A1020]">
                            {m.name}
                          </p>
                          <p className="body-font text-[11px] text-zinc-400">
                            {m.id} · {m.role}
                          </p>
                        </div>
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-160 body-font text-xs">
                <thead>
                  <tr className="text-left text-zinc-400">
                    {[
                      "Staff ID",
                      "Name",
                      "Role",
                      "Books Borrowed",
                      "Overdue",
                      "Status",
                    ].map((h) => (
                      <th key={h} className="px-4 py-3 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredStaff.map((row) => (
                    <tr
                      key={row.id}
                      className="border-t border-zinc-100 text-[#1A1020] transition-colors hover:bg-zinc-50"
                    >
                      <td className="px-4 py-3 font-semibold text-zinc-400">
                        {row.id}
                      </td>
                      <td className="px-4 py-3 font-medium">{row.name}</td>
                      <td className="px-4 py-3 text-zinc-600">{row.role}</td>
                      <td className="px-4 py-3">
                        <BorrowBar borrowed={row.borrowed} limit={row.limit} />
                      </td>
                      <td className="px-4 py-3">
                        {row.overdue > 0 ? (
                          <span className="font-semibold text-rose-600">
                            {row.overdue}
                          </span>
                        ) : (
                          <span className="text-zinc-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <AcademicsStatusBadge tone={statusTone(row.status)}>
                          {row.status}
                        </AcademicsStatusBadge>
                      </td>
                    </tr>
                  ))}
                  {filteredStaff.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-zinc-400"
                      >
                        No staff match this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
