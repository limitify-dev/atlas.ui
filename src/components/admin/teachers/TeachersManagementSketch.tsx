"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Upload, Filter, ChevronRight, UserRound } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import AcademicsSectionHeader from "../academics/shared/AcademicsSectionHeader";
import { useTeachers } from "@/hooks/useTeachers";

type TeacherRow = {
  id: string;
  name: string;
  email?: string;
  gender?: string;
  department?: string;
  subject?: string;
  joinDate?: string;
  status: string;
};

const fallbackTeachers: TeacherRow[] = [
  {
    id: "T-204",
    name: "Jacob Owino",
    gender: "Male",
    department: "Sciences",
    subject: "Physics",
    classes: "10 Blue, 11 Pink",
    joiningDate: "2018-03-15",
    cardNumber: "ST-1034-1T",
  },
  {
    id: "T-115",
    name: "Aisha Kamau",
    gender: "Female",
    department: "Languages",
    subject: "English",
    classes: "9 Green, 10 Blue",
    joiningDate: "2019-07-22",
    cardNumber: "ST-1034-2T",
  },
  {
    id: "T-088",
    name: "Noah Kiptoo",
    gender: "Male",
    department: "Mathematics",
    subject: "Math",
    classes: "8 Gold, 9 Green",
    joiningDate: "2017-01-10",
    cardNumber: "ST-1034-3T",
  },
  {
    id: "T-221",
    name: "Grace Mwende",
    gender: "Female",
    department: "Humanities",
    subject: "History",
    classes: "11 Pink",
    joiningDate: "2020-09-05",
    cardNumber: "ST-1034-4T",
  },
  {
    id: "T-175",
    name: "Peter Njoroge",
    gender: "Male",
    department: "Sciences",
    subject: "Biology",
    classes: "10 Blue",
    joiningDate: "2016-05-30",
    cardNumber: "ST-1034-5T",
  },
  {
    id: "T-309",
    name: "Linda Mensah",
    gender: "Female",
    department: "Arts",
    subject: "Music",
    classes: "8 Gold, 11 Pink",
    joiningDate: "2021-11-12",
    cardNumber: "ST-1034-6T",
  },
  {
    id: "T-142",
    name: "Samuel Wanjiku",
    gender: "Male",
    department: "Languages",
    subject: "French",
    classes: "9 Green, 10 Blue",
    joiningDate: "2019-02-18",
    cardNumber: "ST-1034-7T",
  },
  {
    id: "T-198",
    name: "Emily Achieng",
    gender: "Female",
    department: "Mathematics",
    subject: "Geometry",
    classes: "8 Gold",
    joiningDate: "2018-08-25",
    cardNumber: "ST-1034-8T",
  },
  {
    id: "T-256",
    name: "Michael Otieno",
    gender: "Male",
    department: "Sciences",
    subject: "Chemistry",
    classes: "10 Blue, 11 Pink",
    joiningDate: "2017-12-03",
    cardNumber: "ST-1034-9T",
  },
  {
    id: "T-187",
    name: "Sophia Adhiambo",
    gender: "Female",
    department: "Humanities",
    subject: "Geography",
    classes: "9 Green, 11 Pink",
    joiningDate: "2020-04-14",
    cardNumber: "ST-1034-10T",
  },
  {
    id: "T-312",
    name: "David Kimani",
    gender: "Male",
    department: "Sciences",
    subject: "Physics",
    classes: "1 Blue, 2 Pink",
    joiningDate: "2018-03-15",
    cardNumber: "ST-1034-11T",
  },
];

const PAGE_SIZE = 10;

export default function TeachersManagementSketch() {
  const router = useRouter();
  const { teachers: apiTeachers, isLoading } = useTeachers(1, 500);
  const [query, setQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("All Departments");
  const [selectedStatus, setSelectedStatus] = useState("All Status");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState("Bulk Action");
  const [page, setPage] = useState(1);

  // Convert API teachers to TeacherRow format
  const teacherRows: TeacherRow[] = useMemo(() => {
    if (!apiTeachers?.items || apiTeachers.items.length === 0) {
      return fallbackTeachers;
    }

    return apiTeachers.items.map((t) => ({
      id: t.employeeId || t.id,
      name: `${t.firstName} ${t.lastName}`,
      email: t.email,
      gender: t.status || "Unknown",
      department: t.department || "Unknown",
      subject: t.subject || "Unknown",
      joinDate: t.joinDate,
      status: t.status,
    }));
  }, [apiTeachers]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return teacherRows.filter(
      (t) =>
        (!query ||
          t.name.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q)) &&
        (selectedDept === "All Departments" || t.department === selectedDept),
    );
  }, [query, selectedDept, teacherRows]);

  const totalMale = teacherRows.filter((t) => t.gender === "Male").length;
  const totalFemale = teacherRows.filter((t) => t.gender === "Female").length;
  const malePct = teacherRows.length > 0 ? Math.round((totalMale / teacherRows.length) * 100) : 0;
  const femalePct = 100 - malePct;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const allVisibleSelected =
    pageRows.length > 0 &&
    pageRows.every((row) => selectedIds.includes(row.id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !pageRows.some((r) => r.id === id)),
      );
      return;
    }
    setSelectedIds((prev) => {
      const merged = new Set(prev);
      pageRows.forEach((row) => merged.add(row.id));
      return Array.from(merged);
    });
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <AcademicsSectionHeader
        title="Teachers Management"
        subtitle="Manage teacher profiles and directory operations. Use the filters to find specific teachers"
        breadcrumbs={["Dashboard", "Teachers"]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-5">
          <div>
            <p className="body-font text-xs text-zinc-400 mb-0.5">
              Total Teachers
            </p>
            <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
              {isLoading ? "—" : apiTeachers?.total || teacherRows.length}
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
                className="h-full rounded-l-full bg-[#406AAF]"
                style={{ width: `${malePct}%` }}
              />
              <div className="h-full flex-1 rounded-r-full bg-[#F7DD7D]" />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600">
            <Upload size={13} /> Import
          </button>
          <button className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white">
            <Plus size={13} /> Register Teacher
          </button>
        </div>
      </div>

      <SketchCard
        title="Teacher Directory"
        className="bg-white border border-zinc-200/70 rounded-lg"
      >
        <div className="mb-4 grid gap-2 md:grid-cols-[1fr_auto_auto_auto]">
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by teacher name or staff ID"
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 body-font text-sm outline-none focus:border-[#406AAF] focus:bg-white"
          />
          <select
            value={selectedDept}
            onChange={(e) => {
              setSelectedDept(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-zinc-600"
          >
            {[
              "All Departments",
              "Sciences",
              "Languages",
              "Mathematics",
              "Humanities",
              "Arts",
            ].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-zinc-600"
          >
            {["All Status", "Active", "Probation", "On Leave"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
          <button className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 body-font text-sm text-zinc-600">
            <Filter size={14} /> More
          </button>
        </div>

        {selectedIds.length > 0 ? (
          <div className="mb-4 flex items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50/60 px-3 py-2">
            <p className="body-font text-xs text-zinc-500">
              {selectedIds.length} selected
            </p>
            <div className="flex items-center gap-2">
              <select
                value={bulkAction}
                onChange={(e) => setBulkAction(e.target.value)}
                className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs text-zinc-600"
              >
                <option>Bulk Action</option>
                <option>Edit Selected</option>
                <option>Assign Classes</option>
                <option>Send Notice</option>
                <option>Mark On Leave</option>
              </select>
              <button
                disabled={bulkAction === "Bulk Action"}
                className="rounded-lg bg-[#1A1020] px-3 py-1.5 body-font text-xs font-semibold text-white disabled:opacity-40"
              >
                Apply
              </button>
            </div>
          </div>
        ) : null}

        {filtered.length === 0 ? (
          <p className="body-font text-sm text-zinc-400 py-8 text-center">
            No teachers match your filters.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-245 body-font text-sm">
                <thead>
                  <tr className="text-left text-zinc-400">
                    <th className="px-4 py-2.5 font-medium">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAllVisible}
                        className="h-4 w-4 accent-[#406AAF]"
                      />
                    </th>
                    {[
                      "Teacher",
                      "Staff ID",
                      "Card Number",
                      "Gender",
                      "Department",
                      "Classes",
                      "Joining Date",
                      "",
                    ].map((col) => (
                      <th key={col} className="px-4 py-2.5 font-medium">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((t) => {
                    return (
                      <tr
                        key={t.id}
                        className="border-t border-zinc-100 text-[#1A1020] hover:bg-zinc-50 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(t.id)}
                            onChange={() => toggleSelectOne(t.id)}
                            className="h-4 w-4 accent-[#406AAF]"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#406AAF] text-white">
                              <UserRound size={14} strokeWidth={2.2} />
                            </div>
                            <span className="font-semibold text-[#1A1020]">
                              {t.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-zinc-500">{t.id}</td>
                        <td className="px-4 py-3 text-zinc-500">
                          {t.cardNumber}
                        </td>
                        <td className="px-4 py-3 text-zinc-500">{t.gender}</td>
                        <td className="px-4 py-3 text-zinc-500">
                          {t.department}
                        </td>
                        <td className="px-4 py-3 text-zinc-500">{t.classes}</td>
                        <td className="px-4 py-3 text-zinc-500">
                          {t.joiningDate}
                        </td>

                        <td className="px-4 py-3">
                          <button
                            onClick={() => router.push(`/teachers/${t.id}`)}
                            className="inline-flex items-center gap-1 body-font text-xs font-semibold text-[#406AAF] hover:text-[#1A1020]"
                          >
                            View
                            <ChevronRight size={13} />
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
                  className="px-3 py-1.5 rounded-lg border border-zinc-200 body-font text-xs text-zinc-600 disabled:opacity-40"
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (n) => (
                    <button
                      key={n}
                      onClick={() => setPage(n)}
                      className={`h-7 w-7 rounded-lg body-font text-xs font-medium ${n === currentPage ? "bg-[#1A1020] text-white" : "border border-zinc-200 text-zinc-500"}`}
                    >
                      {n}
                    </button>
                  ),
                )}
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1.5 rounded-lg border border-zinc-200 body-font text-xs text-zinc-600 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </SketchCard>
    </div>
  );
}
