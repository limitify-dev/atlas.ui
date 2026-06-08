'use client';

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Upload, Filter, ChevronRight, UserRound } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import AcademicsSectionHeader from "../academics/shared/AcademicsSectionHeader";
import { useStudents } from "@/hooks/useStudents";

type StudentRow = {
  id: string;
  name: string;
  className: string;
  section: string;
  gender: "Male" | "Female";
  dob: string;
  admissionDate: string;
  address: string;
};

const students: StudentRow[] = [
  {
    id: "1688",
    name: "Amina Diallo",
    className: "8",
    section: "Gold",
    gender: "Female",
    dob: "12 Mar 2012",
    admissionDate: "05 Sep 2022",
    address: "14 Elm St, Nairobi",
  },
  {
    id: "1702",
    name: "Chloe Kim",
    className: "8",
    section: "Gold",
    gender: "Female",
    dob: "24 Jul 2012",
    admissionDate: "05 Sep 2022",
    address: "3 Jasmine Rd, Parklands",
  },
  {
    id: "1715",
    name: "Ethan Mwenda",
    className: "8",
    section: "Gold",
    gender: "Male",
    dob: "09 Oct 2012",
    admissionDate: "05 Sep 2022",
    address: "56 Acorn Way, Kasarani",
  },
  {
    id: "1723",
    name: "Sofia Abubakar",
    className: "8",
    section: "Gold",
    gender: "Female",
    dob: "02 Jan 2012",
    admissionDate: "05 Sep 2022",
    address: "11 Daisy Cl, Ruaka",
  },
  {
    id: "1610",
    name: "Kevin Ouma",
    className: "9",
    section: "Green",
    gender: "Male",
    dob: "07 Jun 2011",
    admissionDate: "03 Sep 2021",
    address: "22 Oak Ave, Nairobi",
  },
  {
    id: "1801",
    name: "Priya Sharma",
    className: "9",
    section: "Green",
    gender: "Female",
    dob: "19 Nov 2011",
    admissionDate: "01 Sep 2021",
    address: "8 Birch Rd, Westlands",
  },
  {
    id: "1618",
    name: "Tobias Nderitu",
    className: "9",
    section: "Green",
    gender: "Male",
    dob: "14 Mar 2011",
    admissionDate: "03 Sep 2021",
    address: "29 Flame Tree Rd, Gigiri",
  },
  {
    id: "1629",
    name: "Yara Mensah",
    className: "9",
    section: "Green",
    gender: "Female",
    dob: "30 Aug 2011",
    admissionDate: "03 Sep 2021",
    address: "6 Coral St, Kileleshwa",
  },
  {
    id: "1637",
    name: "Felix Kamau",
    className: "9",
    section: "Green",
    gender: "Male",
    dob: "18 Dec 2011",
    admissionDate: "03 Sep 2021",
    address: "38 Thorn Cl, Langata",
  },
  {
    id: "1533",
    name: "Maria Njeri",
    className: "10",
    section: "Blue",
    gender: "Female",
    dob: "28 Aug 2010",
    admissionDate: "02 Sep 2020",
    address: "5 Cedar Ln, Kilimani",
  },
  {
    id: "1855",
    name: "Daniel Mwangi",
    className: "10",
    section: "Blue",
    gender: "Male",
    dob: "03 Feb 2010",
    admissionDate: "02 Sep 2020",
    address: "31 Pine St, Karen",
  },
  {
    id: "1541",
    name: "Grace Wanjiku",
    className: "10",
    section: "Blue",
    gender: "Female",
    dob: "25 May 2010",
    admissionDate: "02 Sep 2020",
    address: "19 Maple Ave, Lavington",
  },
  {
    id: "1558",
    name: "Omar Farah",
    className: "10",
    section: "Blue",
    gender: "Male",
    dob: "11 Sep 2010",
    admissionDate: "02 Sep 2020",
    address: "4 Willow St, Runda",
  },
  {
    id: "1406",
    name: "Jason Black",
    className: "11",
    section: "Pink",
    gender: "Male",
    dob: "15 Jan 2009",
    admissionDate: "04 Sep 2019",
    address: "9 Maple Dr, Lavington",
  },
  {
    id: "1732",
    name: "Liam Otieno",
    className: "11",
    section: "Pink",
    gender: "Male",
    dob: "22 Sep 2009",
    admissionDate: "04 Sep 2019",
    address: "17 Willow Cl, Runda",
  },
  {
    id: "1749",
    name: "Rania Hassan",
    className: "11",
    section: "Pink",
    gender: "Female",
    dob: "08 Apr 2009",
    admissionDate: "04 Sep 2019",
    address: "42 Violet Rd, Muthaiga",
  },
  {
    id: "1763",
    name: "Isabelle Ochieng",
    className: "11",
    section: "Pink",
    gender: "Female",
    dob: "03 Jul 2009",
    admissionDate: "04 Sep 2019",
    address: "27 Sunflower Cl, Spring Valley",
  },
  {
    id: "1778",
    name: "Noah Gitonga",
    className: "11",
    section: "Pink",
    gender: "Male",
    dob: "20 Nov 2009",
    admissionDate: "04 Sep 2019",
    address: "15 Birch Ave, Westlands",
  },
  {
    id: "1870",
    name: "Carlos Rivera",
    className: "12",
    section: "Silver",
    gender: "Male",
    dob: "30 Oct 2008",
    admissionDate: "06 Sep 2018",
    address: "7 Acacia St, Gigiri",
  },
  {
    id: "1891",
    name: "Aisha Ndungu",
    className: "12",
    section: "Silver",
    gender: "Female",
    dob: "14 Feb 2008",
    admissionDate: "06 Sep 2018",
    address: "20 Fern Cl, Spring Valley",
  },
  {
    id: "1902",
    name: "Samuel Kiprop",
    className: "12",
    section: "Silver",
    gender: "Male",
    dob: "05 Jun 2008",
    admissionDate: "06 Sep 2018",
    address: "3 Olive Rd, Parklands",
  },
  {
    id: "1916",
    name: "Zara Abdi",
    className: "12",
    section: "Silver",
    gender: "Female",
    dob: "22 Aug 2008",
    admissionDate: "06 Sep 2018",
    address: "9 Jasmine Way, Kilimani",
  },
  {
    id: "1924",
    name: "Victor Mugo",
    className: "12",
    section: "Silver",
    gender: "Male",
    dob: "17 Dec 2008",
    admissionDate: "06 Sep 2018",
    address: "34 Cedar Cl, Karen",
  },
];

const COLUMNS = [
  "",
  "Student",
  "Card Number",
  "School ID",
  "Gender",
  "Section",
  "Admission Date",
  "Address",
  "",
];

const PAGE_SIZE = 20;

export default function StudentsManagementSketch() {
  const router = useRouter();
  const { students: apiStudents, isLoading } = useStudents(1, 500);
  const [query, setQuery] = useState("");
  const [selectedClass, setSelectedClass] = useState("All Classes");
  const [selectedGender, setSelectedGender] = useState("All");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState("Bulk Action");
  const [page, setPage] = useState(1);

  // Convert API students to StudentRow format
  const studentRows: StudentRow[] = useMemo(() => {
    console.log('[StudentsManagement] apiStudents:', apiStudents);

    if (!apiStudents?.items || apiStudents.items.length === 0) {
      console.log('[StudentsManagement] Using fallback hardcoded students');
      return students; // Fallback to hardcoded if API not available
    }

    console.log('[StudentsManagement] Converting API students:', apiStudents.items.length);
    return apiStudents.items.map((s) => ({
      id: s.studentId,
      name: `${s.firstName} ${s.lastName}`,
      className: s.gradeName || "Unknown",
      section: s.sectionName || "Unknown",
      gender: (s.gender === 'MALE' ? 'Male' : s.gender === 'FEMALE' ? 'Female' : 'Male') as "Male" | "Female",
      dob: s.dateOfBirth || "N/A",
      admissionDate: s.admissionDate || "N/A",
      address: s.address || "N/A",
    }));
  }, [apiStudents]);

  const totalMale = studentRows.filter((s) => s.gender === "Male").length;
  const totalFemale = studentRows.filter((s) => s.gender === "Female").length;
  const malePct = studentRows.length > 0 ? Math.round((totalMale / studentRows.length) * 100) : 0;
  const femalePct = 100 - malePct;

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return studentRows.filter(
      (s) =>
        (!query || s.name.toLowerCase().includes(q) || s.id.includes(q)) &&
        (selectedClass === "All Classes" || s.className === selectedClass) &&
        (selectedGender === "All" || s.gender === selectedGender),
    );
  }, [query, selectedClass, selectedGender, studentRows]);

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
    <div className="p-4 sm:p-6 space-y-5">
      {/* Page header */}
      <AcademicsSectionHeader
        title="Students Management"
        subtitle="Manage student profiles and directory operations. Use the filters to find specific students"
        breadcrumbs={["Dashboard", "Students"]}
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          <div>
            <p className="body-font text-xs text-zinc-400 mb-0.5">
              Total Students
            </p>
            <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
              {isLoading ? "—" : apiStudents?.total || studentRows.length}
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
          <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors">
            <Upload size={13} />
            Import
          </button>
          <button className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white hover:opacity-80 transition-opacity">
            <Plus size={13} />
            Register Student
          </button>
        </div>
      </div>

      {/* Directory card */}
      <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
            Student Directory
          </h3>
          <p className="body-font text-xs text-zinc-400">
            {filtered.length} of {students.length} shown
          </p>
        </div>

        {/* Filters */}
        <div className="mb-5 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name or ID…"
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 body-font text-sm outline-none focus:border-[#406AAF] focus:bg-white transition-all placeholder:text-zinc-400"
          />
          <select
            value={selectedClass}
            onChange={(e) => {
              setSelectedClass(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-600 cursor-pointer"
          >
            {["All Classes", "8", "9", "10", "11", "12"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
          <select
            value={selectedGender}
            onChange={(e) => {
              setSelectedGender(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-600 cursor-pointer"
          >
            {["All", "Male", "Female"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
          <button className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 body-font text-sm text-zinc-600 hover:bg-zinc-100 transition-colors">
            <Filter size={14} />
            More
          </button>
        </div>

        {selectedIds.length > 0 ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50/60 px-3 py-2">
            <p className="body-font text-xs text-zinc-500">
              {selectedIds.length} selected
            </p>
            <div className="flex items-center gap-2">
              <select
                value={bulkAction}
                onChange={(e) => setBulkAction(e.target.value)}
                className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs text-zinc-600 outline-none"
              >
                <option>Bulk Action</option>
                <option>Edit Selected</option>
                <option>Assign Class</option>
                <option>Send Notice</option>
                <option>Mark Inactive</option>
              </select>
              <button
                disabled={bulkAction === "Bulk Action"}
                className="rounded-lg bg-[#1A1020] px-3 py-1.5 body-font text-xs font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Apply
              </button>
            </div>
          </div>
        ) : null}

        {/* Table */}
        {filtered.length === 0 ? (
          <p className="body-font text-sm text-zinc-400 py-8 text-center">
            No students match your filters.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table
                className="w-full body-font text-sm"
                style={{ minWidth: "900px" }}
              >
                <thead>
                  <tr className="text-left text-zinc-400">
                    {COLUMNS.map((col, i) => (
                      <th key={i} className="px-4 py-2.5 font-medium">
                        {i === 0 ? (
                          <input
                            type="checkbox"
                            checked={allVisibleSelected}
                            onChange={toggleSelectAllVisible}
                            className="h-4 w-4 accent-[#406AAF]"
                            aria-label="Select all visible students"
                          />
                        ) : (
                          col
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((s) => {
                    return (
                      <tr
                        key={s.id}
                        className="border-t border-zinc-100 text-[#1A1020] hover:bg-zinc-50 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(s.id)}
                            onChange={() => toggleSelectOne(s.id)}
                            className="h-4 w-4 accent-[#406AAF]"
                            aria-label={`Select ${s.name}`}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#406AAF] text-white">
                              <UserRound size={14} strokeWidth={2.2} />
                            </div>
                            <span className="font-semibold text-[#1A1020] leading-tight">
                              {s.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-zinc-500">{`ST-${s.id}-${s.className}${s.section[0]}`}</td>
                        <td className="px-4 py-3 text-zinc-500">#{s.id}</td>
                        <td className="px-4 py-3 text-zinc-500">{s.gender}</td>
                        <td className="px-4 py-3 text-zinc-500">{s.section}</td>
                        <td className="px-4 py-3 text-zinc-500">
                          {s.admissionDate}
                        </td>
                        <td className="px-4 py-3 text-zinc-400 max-w-40 truncate">
                          {s.address}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => router.push(`/students/${s.id}`)}
                            className="inline-flex items-center gap-1 body-font text-xs font-semibold text-[#406AAF] hover:text-[#1A1020] transition-colors"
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

            {/* Pagination */}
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
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (n) => (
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
                  ),
                )}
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
    </div>
  );
}
