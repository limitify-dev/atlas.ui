"use client";

import { useMemo, useState, type DragEvent } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Filter,
  Shuffle,
  UserRound,
  UserSquare2,
  Users,
} from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import AcademicsActionButton from "@/components/admin/academics/shared/AcademicsActionButton";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import AcademicsStatusBadge from "@/components/admin/academics/shared/AcademicsStatusBadge";

type Teacher = {
  id: string;
  name: string;
  cardNumber: string;
  gender: "Male" | "Female";
  department: string;
  joiningDate: string;
  subjects: string[];
  maxPeriods: number;
  assignedBlockIds: string[];
  classTeacherOf?: string;
};

type ClassBlock = {
  id: string;
  className: string;
  course: string;
  department: string;
  periods: number;
  stage: "Primary" | "Ordinary Level" | "Advanced Level";
};

type SlotEntry = {
  course: string;
  className: string;
};

type ScheduleRow = {
  label: string;
  type: "teaching" | "break";
  breakLabel?: string;
};

const weekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const scheduleRows: ScheduleRow[] = [
  { label: "08:15-08:55", type: "teaching" },
  { label: "08:55-09:35", type: "teaching" },
  { label: "09:35-10:15", type: "teaching" },
  { label: "10:30-10:45", type: "break", breakLabel: "Morning Break (15 min)" },
  { label: "10:45-11:25", type: "teaching" },
  { label: "11:25-12:05", type: "teaching" },
  {
    label: "12:20-14:00",
    type: "break",
    breakLabel: "Lunch Break (1 hr 40 min)",
  },
  { label: "14:00-14:40", type: "teaching" },
  { label: "14:40-15:20", type: "teaching" },
  { label: "15:20-16:00", type: "teaching" },
  { label: "16:00-16:40", type: "teaching" },
  { label: "16:40-17:00", type: "break", breakLabel: "Day Close (20 min)" },
];

const teachingSlots = scheduleRows
  .filter((row) => row.type === "teaching")
  .map((row) => row.label);

const classCatalog = [
  { id: "P4", name: "P4" },
  { id: "S1", name: "S1" },
  { id: "S2", name: "S2" },
  { id: "S5MCE", name: "S5 MCE" },
  { id: "S5MPC", name: "S5 MPC" },
  { id: "S6MCE", name: "S6 MCE" },
];

const classBlocks: ClassBlock[] = [
  {
    id: "BLK-001",
    className: "P4",
    course: "Mathematics",
    department: "Sciences",
    periods: 5,
    stage: "Primary",
  },
  {
    id: "BLK-002",
    className: "P4",
    course: "English",
    department: "Languages",
    periods: 5,
    stage: "Primary",
  },
  {
    id: "BLK-003",
    className: "S1",
    course: "Mathematics",
    department: "Sciences",
    periods: 6,
    stage: "Ordinary Level",
  },
  {
    id: "BLK-004",
    className: "S1",
    course: "English",
    department: "Languages",
    periods: 5,
    stage: "Ordinary Level",
  },
  {
    id: "BLK-005",
    className: "S2",
    course: "Integrated Science",
    department: "Sciences",
    periods: 4,
    stage: "Ordinary Level",
  },
  {
    id: "BLK-006",
    className: "S2",
    course: "Mathematics",
    department: "Sciences",
    periods: 6,
    stage: "Ordinary Level",
  },
  {
    id: "BLK-007",
    className: "S5 MCE",
    course: "Economics",
    department: "Business",
    periods: 4,
    stage: "Advanced Level",
  },
  {
    id: "BLK-008",
    className: "S5 MCE",
    course: "Entrepreneurship",
    department: "Business",
    periods: 3,
    stage: "Advanced Level",
  },
  {
    id: "BLK-009",
    className: "S5 MPC",
    course: "Physics",
    department: "Sciences",
    periods: 5,
    stage: "Advanced Level",
  },
  {
    id: "BLK-010",
    className: "S5 MPC",
    course: "Mathematics",
    department: "Sciences",
    periods: 6,
    stage: "Advanced Level",
  },
  {
    id: "BLK-011",
    className: "S6 MCE",
    course: "Economics",
    department: "Business",
    periods: 4,
    stage: "Advanced Level",
  },
  {
    id: "BLK-012",
    className: "S6 MCE",
    course: "General Paper",
    department: "Languages",
    periods: 3,
    stage: "Advanced Level",
  },
];

const PAGE_SIZE = 8;

const initialTeachers: Teacher[] = [
  {
    id: "TCH-001",
    name: "Alice Uwimana",
    cardNumber: "ST-1034-1T",
    gender: "Female",
    department: "Sciences",
    joiningDate: "2019-01-15",
    subjects: ["Mathematics", "Physics"],
    maxPeriods: 24,
    assignedBlockIds: ["BLK-003", "BLK-006", "BLK-010"],
    classTeacherOf: "S1",
  },
  {
    id: "TCH-002",
    name: "Samuel Ndayisenga",
    cardNumber: "ST-1034-2T",
    gender: "Male",
    department: "Languages",
    joiningDate: "2018-07-08",
    subjects: ["English", "General Paper"],
    maxPeriods: 24,
    assignedBlockIds: ["BLK-002", "BLK-004", "BLK-012"],
    classTeacherOf: "P4",
  },
  {
    id: "TCH-003",
    name: "Diane Mukamana",
    cardNumber: "ST-1034-3T",
    gender: "Female",
    department: "Business",
    joiningDate: "2020-02-03",
    subjects: ["Economics", "Entrepreneurship"],
    maxPeriods: 24,
    assignedBlockIds: ["BLK-007", "BLK-008", "BLK-011"],
  },
  {
    id: "TCH-004",
    name: "Jean Bosco",
    cardNumber: "ST-1034-4T",
    gender: "Male",
    department: "Sciences",
    joiningDate: "2017-09-21",
    subjects: ["Integrated Science", "Physics"],
    maxPeriods: 24,
    assignedBlockIds: ["BLK-005", "BLK-009"],
  },
  {
    id: "TCH-005",
    name: "Olivia Keza",
    cardNumber: "ST-1034-5T",
    gender: "Female",
    department: "Languages",
    joiningDate: "2021-05-19",
    subjects: ["English"],
    maxPeriods: 24,
    assignedBlockIds: ["BLK-001"],
  },
];

function buildTimetable(blocks: ClassBlock[]) {
  const expanded: SlotEntry[] = [];
  blocks
    .sort((a, b) => b.periods - a.periods)
    .forEach((block) => {
      for (let i = 0; i < block.periods; i += 1) {
        expanded.push({ course: block.course, className: block.className });
      }
    });

  const totalCells = weekDays.length * teachingSlots.length;
  const cells: Record<string, SlotEntry> = {};

  expanded.slice(0, totalCells).forEach((entry, idx) => {
    const dayIdx = idx % weekDays.length;
    const teachingSlotIdx = Math.floor(idx / weekDays.length);
    const key = `${weekDays[dayIdx]}|${teachingSlots[teachingSlotIdx]}`;
    cells[key] = entry;
  });

  return cells;
}

export default function TeacherAssignmentsSketch() {
  const [teachers, setTeachers] = useState<Teacher[]>(initialTeachers);
  const [selectedTeacherId, setSelectedTeacherId] = useState(
    initialTeachers[0]?.id ?? "",
  );
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [timetableOverrides, setTimetableOverrides] = useState<
    Record<string, Record<string, SlotEntry>>
  >({});
  const [draggingSlotKey, setDraggingSlotKey] = useState<string | null>(null);
  const [dropSlotKey, setDropSlotKey] = useState<string | null>(null);
  const [slotDialogOpen, setSlotDialogOpen] = useState(false);
  const [slotDialogSourceKey, setSlotDialogSourceKey] = useState<string | null>(
    null,
  );
  const [slotDialogDay, setSlotDialogDay] = useState(weekDays[0]);
  const [slotDialogTime, setSlotDialogTime] = useState(teachingSlots[0]);
  const [showUnassignedOnly, setShowUnassignedOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("All Departments");
  const [page, setPage] = useState(1);

  const selectedTeacher =
    teachers.find((teacher) => teacher.id === selectedTeacherId) ?? null;

  const assignedBlocks = useMemo(() => {
    if (!selectedTeacher) return [];
    return classBlocks.filter((block) =>
      selectedTeacher.assignedBlockIds.includes(block.id),
    );
  }, [selectedTeacher]);

  const loadPeriods = assignedBlocks.reduce(
    (sum, block) => sum + block.periods,
    0,
  );
  const loadTone = !selectedTeacher
    ? "neutral"
    : loadPeriods > selectedTeacher.maxPeriods
      ? "danger"
      : loadPeriods >= selectedTeacher.maxPeriods - 2
        ? "warning"
        : "success";

  const timetable = useMemo(() => {
    if (!selectedTeacher) return {};
    return (
      timetableOverrides[selectedTeacher.id] ??
      buildTimetable([...assignedBlocks])
    );
  }, [assignedBlocks, selectedTeacher, timetableOverrides]);

  const allAssignedIds = new Set(
    teachers.flatMap((teacher) => teacher.assignedBlockIds),
  );
  const unassignedBlocks = classBlocks.filter(
    (block) => !allAssignedIds.has(block.id),
  );
  const departmentOptions = [
    "All Departments",
    ...Array.from(new Set(teachers.map((t) => t.department))).sort(),
  ];
  const filteredTeachers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return teachers.filter((teacher) => {
      const matchesSearch =
        q.length === 0 ||
        teacher.name.toLowerCase().includes(q) ||
        teacher.id.toLowerCase().includes(q);
      const matchesDept =
        selectedDept === "All Departments" ||
        teacher.department === selectedDept;
      return matchesSearch && matchesDept;
    });
  }, [query, selectedDept, teachers]);
  const totalPages = Math.max(
    1,
    Math.ceil(filteredTeachers.length / PAGE_SIZE),
  );
  const currentPage = Math.min(page, totalPages);
  const pageRows = filteredTeachers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const getTeacherLoad = (teacher: Teacher) =>
    classBlocks
      .filter((block) => teacher.assignedBlockIds.includes(block.id))
      .reduce((sum, block) => sum + block.periods, 0);

  const getTeacherClasses = (teacher: Teacher) =>
    Array.from(
      new Set(
        classBlocks
          .filter((block) => teacher.assignedBlockIds.includes(block.id))
          .map((block) => block.className),
      ),
    ).join(", ");

  const unassignedByClass = useMemo(() => {
    return unassignedBlocks.reduce<Record<string, ClassBlock[]>>(
      (acc, block) => {
        if (!acc[block.className]) acc[block.className] = [];
        acc[block.className].push(block);
        return acc;
      },
      {},
    );
  }, [unassignedBlocks]);

  const visibleUnassignedBlocks = useMemo(() => {
    if (selectedDept === "All Departments") return unassignedBlocks;
    return unassignedBlocks.filter(
      (block) => block.department === selectedDept,
    );
  }, [selectedDept, unassignedBlocks]);

  const availableBlocksForTeacher = selectedTeacher
    ? classBlocks.filter(
        (block) => block.department === selectedTeacher.department,
      )
    : [];

  const openTeacherDetail = (teacherId: string) => {
    setSelectedTeacherId(teacherId);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setDetailOpen(true);
        setDetailVisible(true);
      }),
    );
  };

  const closeTeacherDetail = () => {
    setDetailVisible(false);
    setDraggingSlotKey(null);
    setDropSlotKey(null);
    setSlotDialogOpen(false);
    setSlotDialogSourceKey(null);
    setTimeout(() => setDetailOpen(false), 200);
  };

  const toggleAssignment = (blockId: string) => {
    if (!selectedTeacher) return;

    setTeachers((prev) =>
      prev.map((teacher) => {
        if (teacher.id !== selectedTeacher.id) return teacher;
        const assigned = teacher.assignedBlockIds.includes(blockId);
        return {
          ...teacher,
          assignedBlockIds: assigned
            ? teacher.assignedBlockIds.filter((id) => id !== blockId)
            : [...teacher.assignedBlockIds, blockId],
        };
      }),
    );
    setTimetableOverrides((prev) => {
      if (!selectedTeacher || !prev[selectedTeacher.id]) return prev;
      const next = { ...prev };
      delete next[selectedTeacher.id];
      return next;
    });
  };

  const updateClassTeacher = (classId: string) => {
    if (!selectedTeacher) return;

    setTeachers((prev) =>
      prev.map((teacher) => {
        if (teacher.id === selectedTeacher.id) {
          return {
            ...teacher,
            classTeacherOf: classId || undefined,
          };
        }

        if (classId && teacher.classTeacherOf === classId) {
          return {
            ...teacher,
            classTeacherOf: undefined,
          };
        }

        return teacher;
      }),
    );
  };

  const rebalanceSuggestion = () => {
    if (!selectedTeacher) return;

    const compatibleUnassigned = classBlocks.filter(
      (block) =>
        !allAssignedIds.has(block.id) &&
        block.department === selectedTeacher.department &&
        selectedTeacher.subjects.includes(block.course),
    );

    if (compatibleUnassigned.length === 0) return;
    toggleAssignment(compatibleUnassigned[0].id);
  };

  const applySlotMove = (sourceKey: string, targetKey: string) => {
    if (!selectedTeacher || sourceKey === targetKey) return;
    setTimetableOverrides((prev) => {
      const base =
        prev[selectedTeacher.id] ?? buildTimetable([...assignedBlocks]);
      const next = { ...base };
      const source = next[sourceKey];
      const target = next[targetKey];
      if (!source) return prev;

      if (target) {
        next[sourceKey] = target;
      } else {
        delete next[sourceKey];
      }
      next[targetKey] = source;
      return { ...prev, [selectedTeacher.id]: next };
    });
  };

  const openSlotDialog = (sourceKey: string) => {
    const [day, time] = sourceKey.split("|");
    setSlotDialogSourceKey(sourceKey);
    setSlotDialogDay(day || weekDays[0]);
    setSlotDialogTime(time || teachingSlots[0]);
    setSlotDialogOpen(true);
  };

  const applySlotFromDialog = () => {
    if (!slotDialogSourceKey) return;
    const targetKey = `${slotDialogDay}|${slotDialogTime}`;
    applySlotMove(slotDialogSourceKey, targetKey);
    setSlotDialogOpen(false);
    setSlotDialogSourceKey(null);
  };

  const handleSlotDragStart = (slotKey: string) => {
    if (!timetable[slotKey]) return;
    setDraggingSlotKey(slotKey);
    setDropSlotKey(slotKey);
  };

  const handleSlotDragOver = (
    event: DragEvent<HTMLDivElement>,
    slotKey: string,
  ) => {
    if (!draggingSlotKey) return;
    event.preventDefault();
    if (dropSlotKey !== slotKey) setDropSlotKey(slotKey);
  };

  const handleSlotDrop = (
    event: DragEvent<HTMLDivElement>,
    slotKey: string,
  ) => {
    event.preventDefault();
    if (!selectedTeacher || !draggingSlotKey) return;
    if (draggingSlotKey === slotKey) {
      setDraggingSlotKey(null);
      setDropSlotKey(null);
      return;
    }

    applySlotMove(draggingSlotKey, slotKey);

    setDraggingSlotKey(null);
    setDropSlotKey(null);
  };

  const handleSlotDragEnd = () => {
    setDraggingSlotKey(null);
    setDropSlotKey(null);
  };

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Teacher Assignments"
        subtitle="Assign teachers to class-course blocks, set class teachers, and auto-build weekly timetables from Monday to Friday."
        breadcrumbs={["Academics", "Teacher Assignments"]}
        actions={
          <>
            <AcademicsActionButton icon={Shuffle}>
              Suggest Assignment
            </AcademicsActionButton>
            <AcademicsActionButton icon={CalendarDays} tone="dark">
              Publish Timetables
            </AcademicsActionButton>
          </>
        }
      />

      {!detailOpen ? (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SketchCard className="rounded-xl bg-white p-4">
            <p className="body-font text-xs text-zinc-400">Teachers</p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
              {teachers.length}
            </p>
          </SketchCard>
          <SketchCard className="rounded-xl bg-white p-4">
            <p className="body-font text-xs text-zinc-400">Assigned Blocks</p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
              {allAssignedIds.size}
            </p>
          </SketchCard>
          <SketchCard className="rounded-xl bg-white p-4">
            <p className="body-font text-xs text-zinc-400">Unassigned Blocks</p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
              {unassignedBlocks.length}
            </p>
          </SketchCard>
          <SketchCard className="rounded-xl bg-white p-4">
            <p className="body-font text-xs text-zinc-400">
              Class Teachers Set
            </p>
            <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
              {teachers.filter((teacher) => teacher.classTeacherOf).length}
            </p>
          </SketchCard>
        </section>
      ) : null}

      {!detailOpen ? (
        <SketchCard
          title="Teacher Directory"
          className="rounded-xl border border-zinc-200/70 bg-white"
        >
          <div className="mb-4 grid gap-2 md:grid-cols-[1fr_auto_auto]">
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
              {departmentOptions.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            <button
              onClick={() => setShowUnassignedOnly((v) => !v)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 body-font text-sm ${
                showUnassignedOnly
                  ? "border-[#406AAF]/40 bg-[#EEF4FB] text-[#2A4A73]"
                  : "border-zinc-200 bg-zinc-50 text-zinc-600"
              }`}
            >
              <Filter size={14} />
              {showUnassignedOnly ? "Showing gaps" : "Highlight gaps"}
            </button>
          </div>

          {filteredTeachers.length === 0 ? (
            <p className="body-font py-8 text-center text-sm text-zinc-400">
              No teachers match your filters.
            </p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-245 body-font text-sm">
                  <thead>
                    <tr className="text-left text-zinc-400">
                      {[
                        "Staff ID",
                        "Teacher",
                        "Department",
                        "Classes",
                        "Class Teacher",
                        "Workload",
                        "",
                      ].map((col) => (
                        <th key={col} className="px-4 py-2.5 font-medium">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows
                      .filter((teacher) => {
                        if (!showUnassignedOnly) return true;
                        const load = getTeacherLoad(teacher);
                        return load < teacher.maxPeriods;
                      })
                      .map((teacher) => {
                        const teacherLoad = getTeacherLoad(teacher);
                        const tone =
                          teacherLoad > teacher.maxPeriods
                            ? "danger"
                            : teacherLoad >= teacher.maxPeriods - 2
                              ? "warning"
                              : "success";

                        return (
                          <tr
                            key={teacher.id}
                            className={`border-t border-zinc-100 text-[#1A1020] transition-colors hover:bg-zinc-50 ${
                              selectedTeacherId === teacher.id
                                ? "bg-[#F7FAFF]"
                                : ""
                            }`}
                          >
                            <td className="px-4 py-3">
                              <span className="font-semibold text-[#1A1020]">
                                {teacher.id}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#406AAF] text-white">
                                  <UserRound size={14} strokeWidth={2.2} />
                                </div>
                                <span className="font-semibold">
                                  {teacher.name}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-zinc-500">
                              {teacher.department}
                            </td>
                            <td className="px-4 py-3 text-zinc-500">
                              {getTeacherClasses(teacher) || "-"}
                            </td>
                            <td className="px-4 py-3 text-zinc-500">
                              {teacher.classTeacherOf || "-"}
                            </td>
                            <td className="px-4 py-3">
                              <AcademicsStatusBadge tone={tone}>
                                {teacherLoad}/{teacher.maxPeriods} p/w
                              </AcademicsStatusBadge>
                            </td>
                            <td className="px-4 py-3">
                              <button
                                onClick={() => openTeacherDetail(teacher.id)}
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
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}-
                  {Math.min(currentPage * PAGE_SIZE, filteredTeachers.length)}{" "}
                  of {filteredTeachers.length}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs text-zinc-600 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (n) => (
                      <button
                        key={n}
                        onClick={() => setPage(n)}
                        className={`h-7 w-7 rounded-lg body-font text-xs font-medium ${
                          n === currentPage
                            ? "bg-[#1A1020] text-white"
                            : "border border-zinc-200 text-zinc-500"
                        }`}
                      >
                        {n}
                      </button>
                    ),
                  )}
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs text-zinc-600 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </SketchCard>
      ) : null}

      {!detailOpen ? (
        <SketchCard
          title="Unassigned Teaching Blocks"
          className="rounded-xl border border-zinc-200/70 bg-white"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="body-font text-xs text-zinc-500">
              Blocks without teacher allocation
              {selectedDept !== "All Departments" ? ` · ${selectedDept}` : ""}
            </p>
            <AcademicsStatusBadge
              tone={visibleUnassignedBlocks.length > 0 ? "warning" : "success"}
            >
              {visibleUnassignedBlocks.length} open
            </AcademicsStatusBadge>
          </div>

          {visibleUnassignedBlocks.length === 0 ? (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 body-font text-xs text-emerald-700">
              All class-course blocks are assigned for this view.
            </p>
          ) : (
            <div className="space-y-2">
              {Object.entries(unassignedByClass)
                .filter(([_, blocks]) =>
                  selectedDept === "All Departments"
                    ? true
                    : blocks.some((block) => block.department === selectedDept),
                )
                .map(([className, blocks]) => (
                  <div
                    key={className}
                    className="rounded-lg border border-zinc-200 bg-zinc-50 p-3"
                  >
                    <p className="body-font text-xs font-semibold text-[#1A1020]">
                      {className}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {blocks
                        .filter((block) =>
                          selectedDept === "All Departments"
                            ? true
                            : block.department === selectedDept,
                        )
                        .map((block) => (
                          <span
                            key={block.id}
                            className="rounded-full bg-white px-2.5 py-1 body-font text-[11px] text-zinc-600"
                          >
                            {block.course} · {block.periods}p
                          </span>
                        ))}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </SketchCard>
      ) : null}

      {detailOpen && selectedTeacher ? (
        <section
          className={`space-y-4 rounded-2xl bg-white p-5 sm:p-6 transition-all duration-200 ease-out ${
            detailVisible
              ? "translate-y-0 opacity-100"
              : "translate-y-3 opacity-0"
          }`}
        >
          <SketchCard className="rounded-xl bg-white p-4">
            <div className="mb-3">
              <button
                onClick={closeTeacherDetail}
                className="inline-flex items-center gap-1 body-font text-xs font-semibold text-zinc-400 transition-colors hover:text-[#1A1020]"
              >
                <ChevronLeft size={13} />
                Back to teacher directory
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
              <div>
                <h3 className="atlas-font text-sm font-black text-[#1A1020]">
                  {selectedTeacher.name}
                </h3>
                <p className="body-font mt-1 text-xs text-zinc-500">
                  {selectedTeacher.department} · Joined{" "}
                  {selectedTeacher.joiningDate}
                </p>
              </div>
              <AcademicsStatusBadge tone={loadTone}>
                {loadPeriods}/{selectedTeacher.maxPeriods} periods/week
              </AcademicsStatusBadge>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {selectedTeacher.subjects.map((subject) => (
                <div
                  key={subject}
                  className="rounded-lg bg-zinc-50 px-3 py-2 body-font text-xs text-zinc-600"
                >
                  {subject}
                </div>
              ))}
            </div>

            <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_260px]">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <UserSquare2 size={14} className="text-[#406AAF]" />
                    <p className="body-font text-xs font-semibold text-zinc-600">
                      Teaching Blocks
                    </p>
                  </div>
                  <button
                    onClick={rebalanceSuggestion}
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 body-font text-[11px] font-semibold text-zinc-700"
                  >
                    <Shuffle size={12} />
                    Auto suggest
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {availableBlocksForTeacher.map((block) => {
                    const checked = selectedTeacher.assignedBlockIds.includes(
                      block.id,
                    );
                    const isRecommended = selectedTeacher.subjects.includes(
                      block.course,
                    );

                    return (
                      <label
                        key={block.id}
                        className={`rounded-lg border px-3 py-2 body-font text-xs ${
                          checked
                            ? "border-[#427AB5]/40 bg-[#EEF4FB]"
                            : "border-zinc-200 bg-white"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAssignment(block.id)}
                            className="mt-0.5 h-4 w-4 accent-[#406AAF]"
                          />
                          <div>
                            <p className="font-semibold text-[#1A1020]">
                              {block.className} · {block.course}
                            </p>
                            <p className="text-zinc-500">
                              {block.periods} periods · {block.stage}
                            </p>
                            {!isRecommended ? (
                              <p className="mt-1 text-[11px] text-amber-600">
                                Outside listed subjects
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center gap-2">
                  <Users size={14} className="text-[#406AAF]" />
                  <p className="body-font text-xs font-semibold text-zinc-600">
                    Class Teacher
                  </p>
                </div>
                <select
                  value={selectedTeacher.classTeacherOf ?? ""}
                  onChange={(event) => updateClassTeacher(event.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700"
                >
                  <option value="">Not assigned</option>
                  {classCatalog.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <p className="mt-2 body-font text-xs text-zinc-500">
                  One class can only have one class teacher at a time.
                </p>
              </div>
            </div>
          </SketchCard>

          <SketchCard className="rounded-xl bg-white p-0">
            <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3">
              <div className="flex items-center gap-2">
                <Clock3 size={14} className="text-[#406AAF]" />
                <h3 className="atlas-font text-sm font-black text-[#1A1020]">
                  Weekly Timetable
                </h3>
              </div>
              <p className="body-font text-xs text-zinc-500">
                Scheduler view · Monday - Friday · Drag and drop enabled
              </p>
            </div>
            <div className="overflow-x-auto">
              <div className="min-w-245 body-font text-xs">
                <div className="sticky top-0 z-20 grid grid-cols-[130px_repeat(5,minmax(170px,1fr))] border-b border-zinc-200 bg-white">
                  <div className="sticky left-0 z-30 border-r border-zinc-100 bg-white px-4 py-3 font-semibold text-zinc-500">
                    Time
                  </div>
                  {weekDays.map((day) => (
                    <div
                      key={day}
                      className="border-r border-zinc-100 px-4 py-3 font-semibold text-zinc-500 last:border-r-0"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                {scheduleRows.map((row) =>
                  row.type === "break" ? (
                    <div
                      key={row.label}
                      className="grid grid-cols-[130px_repeat(5,minmax(170px,1fr))] border-b border-zinc-100 bg-amber-50/60 last:border-b-0"
                    >
                      <div className="sticky left-0 z-10 border-r border-zinc-100 bg-amber-50/60 px-4 py-3 text-[11px] font-semibold text-amber-700">
                        {row.label}
                      </div>
                      <div className="col-span-5 flex items-center border-r-0 px-3 py-3">
                        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                          {row.breakLabel}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div
                      key={row.label}
                      className="grid grid-cols-[130px_repeat(5,minmax(170px,1fr))] border-b border-zinc-100 last:border-b-0"
                    >
                      <div className="sticky left-0 z-10 border-r border-zinc-100 bg-white px-4 py-3 text-[11px] font-semibold text-zinc-600">
                        {row.label}
                      </div>
                      {weekDays.map((day) => {
                        const key = `${day}|${row.label}`;
                        const cell = timetable[key];
                        return (
                          <div
                            key={key}
                            onDragOver={(event) =>
                              handleSlotDragOver(event, key)
                            }
                            onDrop={(event) => handleSlotDrop(event, key)}
                            className={`border-r border-zinc-100 px-2 py-2 last:border-r-0 ${
                              dropSlotKey === key ? "bg-[#F3F8FF]" : ""
                            }`}
                          >
                            {cell ? (
                              <div
                                draggable
                                onDragStart={() => handleSlotDragStart(key)}
                                onDragEnd={handleSlotDragEnd}
                                className={`cursor-grab rounded-lg border border-[#CFE1F7] bg-[#EEF4FB] px-2.5 py-2.5 active:cursor-grabbing ${
                                  draggingSlotKey === key ? "opacity-60" : ""
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <p className="font-semibold text-[#1A1020]">
                                    {cell.course}
                                  </p>
                                  <button
                                    type="button"
                                    draggable={false}
                                    onClick={(event) => {
                                      event.preventDefault();
                                      event.stopPropagation();
                                      openSlotDialog(key);
                                    }}
                                    className="rounded border border-[#CFE1F7] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#406AAF] hover:bg-[#F4F8FD]"
                                  >
                                    Set slot
                                  </button>
                                </div>
                                <p className="mt-0.5 text-[11px] text-zinc-600">
                                  {cell.className}
                                </p>
                              </div>
                            ) : (
                              <div className="rounded-lg border border-dashed border-zinc-200 px-2.5 py-2.5 text-[11px] text-zinc-400">
                                Free slot
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ),
                )}
              </div>
            </div>
          </SketchCard>
          {slotDialogOpen && slotDialogSourceKey ? (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
              <div className="w-full max-w-sm rounded-xl bg-white p-4 shadow-xl">
                <h4 className="atlas-font text-sm font-black text-[#1A1020]">
                  Set Timetable Slot
                </h4>
                <p className="body-font mt-1 text-xs text-zinc-500">
                  Choose a new day and period. If occupied, slots will swap.
                </p>
                <div className="mt-3 space-y-2">
                  <select
                    value={slotDialogDay}
                    onChange={(event) => setSlotDialogDay(event.target.value)}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700"
                  >
                    {weekDays.map((day) => (
                      <option key={day}>{day}</option>
                    ))}
                  </select>
                  <select
                    value={slotDialogTime}
                    onChange={(event) => setSlotDialogTime(event.target.value)}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs text-zinc-700"
                  >
                    {teachingSlots.map((slot) => (
                      <option key={slot}>{slot}</option>
                    ))}
                  </select>
                </div>
                <div className="mt-4 flex justify-end gap-2">
                  <button
                    onClick={() => {
                      setSlotDialogOpen(false);
                      setSlotDialogSourceKey(null);
                    }}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={applySlotFromDialog}
                    className="rounded-lg bg-[#1A1020] px-3 py-1.5 body-font text-xs font-semibold text-white"
                  >
                    Apply Slot
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
