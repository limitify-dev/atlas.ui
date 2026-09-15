"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  Plus,
  Upload,
  Filter,
  ChevronRight,
  Pencil,
  Trash2,
  UserRound,
} from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import { TableSkeleton } from "@/components/ui/Skeletons";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import AcademicsSectionHeader from "../academics/shared/AcademicsSectionHeader";
import { useStudents, useStudentStats } from "@/hooks/useStudents";
import { useClassrooms } from "@/hooks/useClassrooms";
import BulkUploadModal from "@/components/admin/common/BulkUploadModal";
import { getCombinations } from "@/lib/combinations";
import { deleteStudents } from "@/lib/students";
import RegisterStudentDrawer from "./RegisterStudentDrawer";
import EditStudentDrawer, { type EditableStudent } from "./EditStudentDrawer";

type StudentRow = {
  id: string;
  uuid: string;
  name: string;
  className: string;
  section: string;
  combination: string | null;
  gender: "Male" | "Female";
  program: "Boarding" | "Day" | null;
  dob: string;
  admissionDate: string;
  photoUrl?: string | null;
  raw: EditableStudent;
};

const COLUMNS = [
  "",
  "Student",
  "Student ID",
  "Gender",
  "Program",
  "Classroom",
  "Admission Date",
  "",
];

const PAGE_SIZE = 20;

/** Compact page list with ellipses, e.g. [1, "…", 5, 6, 7, "…", 40]. */
function pageWindow(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "ellipsis")[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) pages.push("ellipsis");
  for (let i = left; i <= right; i++) pages.push(i);
  if (right < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export default function StudentsManagementSketch() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { grades } = useClassrooms();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedGrade, setSelectedGrade] = useState("All Grades");
  const [selectedGender, setSelectedGender] = useState("All");
  const [selectedCombination, setSelectedCombination] = useState("All");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showRegisterDrawer, setShowRegisterDrawer] = useState(false);
  const [showBulkEdit, setShowBulkEdit] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Debounce the search box so we query the server per pause, not per keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const gradeOptions = useMemo(() => {
    const items = (grades?.items ?? [])
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name));
    return ["All Grades", ...items.map((g) => g.name)];
  }, [grades]);

  // Combinations power the advanced-level filter + the classroom chip. The
  // endpoint is academics-gated — on other tenants this resolves to [] and the
  // filter simply doesn't render.
  const { data: combinations } = useQuery({
    queryKey: ["combinations"],
    queryFn: () => getCombinations(),
    staleTime: 5 * 60_000,
  });
  const combinationOptions = useMemo(() => {
    const codes = (combinations ?? [])
      .map((c) => c.code)
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));
    return ["All", ...codes];
  }, [combinations]);

  // Map the UI filter labels to server params.
  const gradeId = useMemo(() => {
    if (selectedGrade === "All Grades") return undefined;
    return grades?.items?.find((g) => g.name === selectedGrade)?.id;
  }, [selectedGrade, grades]);
  const genderParam =
    selectedGender === "Male"
      ? "MALE"
      : selectedGender === "Female"
        ? "FEMALE"
        : undefined;
  const combinationParam =
    selectedCombination === "All" ? undefined : selectedCombination;

  // Filter/search changes reset to page 1 in their onChange handlers below.
  // Server does the filtering + paging — we no longer fetch the whole roster.
  const {
    students: apiStudents,
    isLoading,
    refetch,
  } = useStudents({
    page,
    limit: PAGE_SIZE,
    search: debouncedQuery || undefined,
    gradeId,
    gender: genderParam,
    combination: combinationParam,
  });
  const { stats } = useStudentStats();

  const total = apiStudents?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  // The API returns exactly the current page; map it to display rows.
  const studentRows: StudentRow[] = useMemo(() => {
    if (!apiStudents?.items) return [];
    return apiStudents.items.map((s) => ({
      id: s.studentId,
      uuid: s.id,
      name: `${s.firstName} ${s.lastName}`,
      className: s.gradeName || "Unknown",
      section: s.sectionName || "Unknown",
      combination: s.combinationCode ?? null,
      gender: (s.gender === "MALE"
        ? "Male"
        : s.gender === "FEMALE"
          ? "Female"
          : "Male") as "Male" | "Female",
      program:
        s.program === "BOARDING"
          ? "Boarding"
          : s.program === "DAY"
            ? "Day"
            : null,
      dob: s.dateOfBirth || "N/A",
      admissionDate: s.admissionDate
        ? new Date(s.admissionDate).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })
        : "N/A",
      photoUrl: (s as { photoUrl?: string | null }).photoUrl ?? null,
      raw: s as unknown as EditableStudent,
    }));
  }, [apiStudents]);

  // Gender tiles come from tenant-wide stats (not just the visible page).
  const totalMale = stats?.male ?? 0;
  const totalFemale = stats?.female ?? 0;
  const genderTotal = totalMale + totalFemale;
  const malePct =
    genderTotal > 0 ? Math.round((totalMale / genderTotal) * 100) : 0;
  const femalePct = 100 - malePct;

  // Boarding / day-scholar split — also tenant-wide.
  const totalBoarding = stats?.boarding ?? 0;
  const totalDay = stats?.day ?? 0;
  const programTotal = totalBoarding + totalDay;
  const boardingPct =
    programTotal > 0 ? Math.round((totalBoarding / programTotal) * 100) : 0;

  // The server already filtered/paginated — these ARE the visible rows.
  const pageRows = studentRows;

  const allVisibleSelected =
    pageRows.length > 0 &&
    pageRows.every((row) => selectedIds.includes(row.uuid));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !pageRows.some((r) => r.uuid === id)),
      );
      return;
    }

    setSelectedIds((prev) => {
      const merged = new Set(prev);
      pageRows.forEach((row) => merged.add(row.uuid));
      return Array.from(merged);
    });
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    const { deleted, failed } = await deleteStudents(selectedIds);
    setDeleting(false);
    // Students feed rosters, classroom counts, attendance and dashboards — mark
    // every cached query stale so the whole app reflects the removal.
    void queryClient.invalidateQueries();
    if (failed.length > 0) {
      setDeleteError(
        `Deleted ${deleted}. ${failed.length} could not be removed — they may have linked records.`,
      );
      setSelectedIds(failed.map((f) => f.id));
      return;
    }
    setShowDeleteConfirm(false);
    setSelectedIds([]);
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

          <div className="h-10 w-px bg-zinc-200" />

          <div className="space-y-1.5">
            <div className="flex items-center gap-4 body-font text-xs">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#427AB5]" />
                <span className="text-zinc-500">Boarding</span>
                <span className="font-semibold text-[#1A1020]">
                  {totalBoarding}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                <span className="text-zinc-500">Day</span>
                <span className="font-semibold text-[#1A1020]">{totalDay}</span>
              </div>
            </div>
            {programTotal > 0 ? (
              <div className="flex h-1.5 w-40 overflow-hidden rounded-full bg-zinc-100">
                <div
                  className="h-full rounded-l-full bg-[#427AB5]"
                  style={{ width: `${boardingPct}%` }}
                />
                <div className="h-full flex-1 rounded-r-full bg-amber-400" />
              </div>
            ) : (
              <p className="body-font text-[10px] text-zinc-400">
                Not recorded yet
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowUploadModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors"
          >
            <Upload size={13} />
            Import
          </button>
          <button
            onClick={() => setShowRegisterDrawer(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#427AB5] px-3 py-2 body-font text-xs font-semibold text-white hover:opacity-80 transition-opacity"
          >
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
            {isLoading ? "—" : total} of {stats?.totalEnrolled ?? total} shown
          </p>
        </div>

        {/* Filters */}
        <div
          className={`mb-5 grid gap-2 ${
            combinationOptions.length > 1
              ? "sm:grid-cols-[1fr_auto_auto_auto_auto]"
              : "sm:grid-cols-[1fr_auto_auto_auto]"
          }`}
        >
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
            value={selectedGrade}
            onChange={(e) => {
              setSelectedGrade(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-600 cursor-pointer"
          >
            {gradeOptions.map((o) => (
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
          {combinationOptions.length > 1 ? (
            <select
              value={selectedCombination}
              onChange={(e) => {
                setSelectedCombination(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-600 cursor-pointer"
              aria-label="Filter by combination"
            >
              {combinationOptions.map((o) => (
                <option key={o} value={o}>
                  {o === "All" ? "All Combinations" : o}
                </option>
              ))}
            </select>
          ) : null}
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
              <button
                onClick={() => setSelectedIds([])}
                className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 body-font text-xs font-semibold text-zinc-500 hover:bg-zinc-50"
              >
                Clear
              </button>
              <button
                onClick={() => setShowBulkEdit(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-1.5 body-font text-xs font-semibold text-white"
              >
                <Pencil size={12} /> Edit Selected
              </button>
              <button
                onClick={() => {
                  setDeleteError(null);
                  setShowDeleteConfirm(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 body-font text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                <Trash2 size={12} /> Delete
              </button>
            </div>
          </div>
        ) : null}

        {/* Table */}
        {isLoading ? (
          <TableSkeleton columns={COLUMNS.length} minWidth="900px" />
        ) : total === 0 ? (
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
                            checked={selectedIds.includes(s.uuid)}
                            onChange={() => toggleSelectOne(s.uuid)}
                            className="h-4 w-4 accent-[#406AAF]"
                            aria-label={`Select ${s.name}`}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {s.photoUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={s.photoUrl}
                                alt={s.name}
                                className="h-8 w-8 shrink-0 rounded-full object-cover"
                              />
                            ) : (
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#406AAF] text-white">
                                <UserRound size={14} strokeWidth={2.2} />
                              </div>
                            )}
                            <span className="atlas-font font-black text-[#1A1020] leading-tight">
                              {s.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-zinc-500 font-mono text-xs">
                          {s.id}
                        </td>
                        <td className="px-4 py-3 text-zinc-500">{s.gender}</td>
                        <td className="px-4 py-3">
                          {s.program ? (
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                                s.program === "Boarding"
                                  ? "bg-[#406AAF]/10 text-[#406AAF]"
                                  : "bg-amber-400/15 text-amber-700"
                              }`}
                            >
                              {s.program}
                            </span>
                          ) : (
                            <span className="text-zinc-300">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-zinc-500">
                          <span className="inline-flex items-center gap-1.5">
                            <span>
                              {s.className}
                              {s.section}
                            </span>
                            {s.combination &&
                            s.combination.toUpperCase() !==
                              s.section.toUpperCase() ? (
                              <span className="rounded-md bg-[#406AAF]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#406AAF]">
                                {s.combination}
                              </span>
                            ) : null}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-zinc-500">
                          {s.admissionDate}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-3">
                            <button
                              onClick={() =>
                                // Shared student detail page (not module-scoped).
                                router.push(`/students/${s.uuid}`)
                              }
                              className="inline-flex items-center gap-1 body-font text-xs font-semibold text-[#406AAF] hover:text-[#1A1020] transition-colors"
                            >
                              View
                              <ChevronRight size={13} />
                            </button>
                          </div>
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
                {Math.min(currentPage * PAGE_SIZE, total)} of {total}
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1.5 rounded-lg border border-zinc-200 body-font text-xs text-zinc-600 hover:bg-zinc-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>
                {pageWindow(currentPage, totalPages).map((n, i) =>
                  n === "ellipsis" ? (
                    <span
                      key={`e${i}`}
                      className="h-7 w-7 flex items-center justify-center body-font text-xs text-zinc-400"
                    >
                      …
                    </span>
                  ) : (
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

      <BulkUploadModal
        type="students"
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        onSuccess={() => {
          setShowUploadModal(false);
          refetch?.();
        }}
      />

      {showRegisterDrawer && (
        <RegisterStudentDrawer
          onClose={() => setShowRegisterDrawer(false)}
          onSuccess={() => {
            setShowRegisterDrawer(false);
            refetch?.();
          }}
        />
      )}

      {showBulkEdit && (
        <EditStudentDrawer
          ids={selectedIds}
          onClose={() => setShowBulkEdit(false)}
          onSuccess={() => {
            setShowBulkEdit(false);
            setSelectedIds([]);
            refetch?.();
          }}
        />
      )}

      <ConfirmDialog
        open={showDeleteConfirm}
        title={`Delete ${selectedIds.length} ${
          selectedIds.length === 1 ? "student" : "students"
        }?`}
        body={
          <>
            This permanently removes the selected{" "}
            {selectedIds.length === 1 ? "record" : "records"} and cannot be
            undone. Attendance history tied to{" "}
            {selectedIds.length === 1 ? "this student" : "these students"} is
            removed with {selectedIds.length === 1 ? "them" : "each of them"}.
          </>
        }
        confirmLabel="Delete"
        busy={deleting}
        error={deleteError}
        onCancel={() => setShowDeleteConfirm(false)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
