"use client";

import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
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
import { api } from "@/lib/api";
import { deleteTeachers } from "@/lib/teachers";
import { useTeachers, useTeacherStats } from "@/hooks/useTeachers";
import BulkUploadModal from "@/components/admin/common/BulkUploadModal";
import RegisterTeacherDrawer from "./RegisterTeacherDrawer";
import EditTeacherDrawer, { type EditableTeacher } from "./EditTeacherDrawer";

type TeacherRow = {
  id: string; // UUID — used for routing & selection
  teacherId: string;
  name: string;
  email?: string;
  gender?: string;
  department?: string;
  subject?: string;
  joiningDate?: string;
  classes?: string;
  status: string;
  photoUrl?: string | null;
  raw: EditableTeacher;
};

const PAGE_SIZE = 10;

function formatGender(g?: string): string {
  if (!g) return "—";
  const v = g.toUpperCase();
  if (v === "MALE") return "Male";
  if (v === "FEMALE") return "Female";
  return g;
}

function formatDate(d?: string): string {
  if (!d) return "—";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function TeachersManagementSketch() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("All Departments");
  const [selectedStatus, setSelectedStatus] = useState("All Status");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showRegisterDrawer, setShowRegisterDrawer] = useState(false);
  const [showBulkEdit, setShowBulkEdit] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Debounce search so we query the server per pause, not per keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const { stats } = useTeacherStats();
  const department =
    selectedDept === "All Departments" ? undefined : selectedDept;

  // Server does the filtering + paging — no more fetching the whole roster.
  const {
    teachers: apiTeachers,
    isLoading,
    refetch,
  } = useTeachers({
    page,
    limit: PAGE_SIZE,
    search: debouncedQuery || undefined,
    department,
  });

  // Real classes each teacher teaches (teacher UUID → class labels), from alignment
  const [classMap, setClassMap] = useState<Record<string, string[]>>({});
  const [classesLoading, setClassesLoading] = useState(false);

  useEffect(() => {
    const items = apiTeachers?.items ?? [];
    if (items.length === 0) return;
    let cancelled = false;
    setClassesLoading(true);
    Promise.allSettled(
      items.map((t) =>
        api.get<any>(`/academics/teacher-alignments/${t.id}`).then((res) => {
          // Distinct grades the teacher teaches (not individual sections)
          const byGrade = new Map<string, string>();
          for (const s of res.data?.sections ?? []) {
            const label = s.grade?.name || s.grade?.code || s.gradeId;
            if (label) byGrade.set(s.gradeId ?? label, label);
          }
          return { id: t.id, labels: Array.from(byGrade.values()) };
        }),
      ),
    )
      .then((results) => {
        if (cancelled) return;
        const map: Record<string, string[]> = {};
        for (const r of results) {
          if (r.status === "fulfilled") map[r.value.id] = r.value.labels;
        }
        setClassMap(map);
      })
      .finally(() => {
        if (!cancelled) setClassesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [apiTeachers]);

  // Convert API teachers to TeacherRow format
  const teacherRows: TeacherRow[] = useMemo(() => {
    if (!apiTeachers?.items || apiTeachers.items.length === 0) {
      return [];
    }

    return apiTeachers.items.map((t) => ({
      id: t.id, // UUID for routing & selection
      teacherId: t.teacherId || t.employeeId || "—",
      name: `${t.firstName} ${t.lastName}`,
      email: t.email,
      gender: t.gender,
      department: t.department || "Unknown",
      subject: t.subject || "Unknown",
      joiningDate: t.joiningDate || t.joinDate,
      classes: t.subject || "—",
      status: t.status,
      photoUrl: (t as { photoUrl?: string | null }).photoUrl ?? null,
      raw: t as unknown as EditableTeacher,
    }));
  }, [apiTeachers]);

  // Gender tiles come from tenant-wide stats, not just the visible page.
  const totalMale = stats?.male ?? 0;
  const totalFemale = stats?.female ?? 0;
  const genderTotal = totalMale + totalFemale;
  const malePct =
    genderTotal > 0 ? Math.round((totalMale / genderTotal) * 100) : 0;
  const femalePct = 100 - malePct;

  const total = apiTeachers?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  // Server already filtered/paginated — these ARE the visible rows.
  const pageRows = teacherRows;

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

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    const { deleted, failed } = await deleteTeachers(selectedIds);
    setDeleting(false);
    // Teachers feed class assignments, timetables and dashboards — mark every
    // cached query stale so the whole app reflects the removal.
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
          <button
            onClick={() => setShowUploadModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors"
          >
            <Upload size={13} /> Import
          </button>
          <button
            onClick={() => setShowRegisterDrawer(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#427AB5] px-3 py-2 body-font text-xs font-semibold text-white hover:opacity-80 transition-opacity"
          >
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
            placeholder="Search by teacher name or teacher ID"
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
            {["All Departments", ...(stats?.departments ?? [])].map((o) => (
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

        {isLoading ? (
          <TableSkeleton columns={8} minWidth="980px" />
        ) : total === 0 ? (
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
                      "Teacher ID",
                      "Gender",
                      "Department",
                      "Grades",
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
                            {t.photoUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={t.photoUrl}
                                alt={t.name}
                                className="h-8 w-8 shrink-0 rounded-full object-cover"
                              />
                            ) : (
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#406AAF] text-white">
                                <UserRound size={14} strokeWidth={2.2} />
                              </div>
                            )}
                            <span className="atlas-font font-black text-[#1A1020]">
                              {t.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-zinc-500 font-mono text-xs">
                          {t.teacherId}
                        </td>
                        <td className="px-4 py-3 text-zinc-500">
                          {formatGender(t.gender)}
                        </td>
                        <td className="px-4 py-3 text-zinc-500">
                          {t.department}
                        </td>
                        <td className="px-4 py-3 text-zinc-500">
                          {classMap[t.id]?.length ? (
                            <span
                              className="block max-w-52 truncate"
                              title={classMap[t.id].join(", ")}
                            >
                              {classMap[t.id].join(", ")}
                            </span>
                          ) : classesLoading ? (
                            "…"
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3 text-zinc-500">
                          {formatDate(t.joiningDate)}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-3">
                            <button
                              onClick={() => router.push(`/teachers/${t.id}`)}
                              className="inline-flex items-center gap-1 body-font text-xs font-semibold text-[#406AAF] hover:text-[#1A1020]"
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

            <div className="mt-4 flex items-center justify-between gap-4 border-t border-zinc-100 pt-4">
              <p className="body-font text-xs text-zinc-400">
                Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                {Math.min(currentPage * PAGE_SIZE, total)} of {total}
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

      <BulkUploadModal
        type="teachers"
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        onSuccess={() => {
          setShowUploadModal(false);
          refetch?.();
        }}
      />

      {showRegisterDrawer && (
        <RegisterTeacherDrawer
          onClose={() => setShowRegisterDrawer(false)}
          onSuccess={() => {
            setShowRegisterDrawer(false);
            refetch?.();
          }}
        />
      )}

      {showBulkEdit && (
        <EditTeacherDrawer
          ids={selectedIds}
          departments={stats?.departments ?? []}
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
          selectedIds.length === 1 ? "teacher" : "teachers"
        }?`}
        body={
          <>
            This permanently removes the selected{" "}
            {selectedIds.length === 1 ? "teacher profile" : "teacher profiles"}{" "}
            and cannot be undone. Class and timetable assignments tied to{" "}
            {selectedIds.length === 1 ? "this teacher" : "these teachers"} are
            cleared.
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
