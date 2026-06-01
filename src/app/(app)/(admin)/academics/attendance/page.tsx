"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Download, Printer, UserCheck2 } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";

type AttendanceStatus = "Present" | "Absent" | "Late" | "Excused";
type AttendanceScope = "school";

type AttendanceRecord = {
  id: string;
  scope: AttendanceScope;
  classroomId: string;
  classroomName: string;
  date: string;
  timeRange?: string;
  studentId: string;
  studentName: string;
  status: AttendanceStatus;
  notes?: string;
  // Future extension point for course attendance.
  courseId?: string | null;
};

type ClassroomOption = {
  id: string;
  name: string;
};

const classrooms: ClassroomOption[] = [
  { id: "cls-p1-a", name: "P1 A" },
  { id: "cls-p2-a", name: "P2 A" },
  { id: "cls-s3-a", name: "S3 A" },
  { id: "cls-s4-mcb", name: "S4 MCB" },
];

const attendanceRecords: AttendanceRecord[] = [
  {
    id: "att-1",
    scope: "school",
    classroomId: "cls-p1-a",
    classroomName: "P1 A",
    date: "2026-05-14",
    studentId: "st-1001",
    studentName: "Aline Uwase",
    status: "Present",
    notes: "On time",
    timeRange: "07:30–12:00",
  },
  {
    id: "att-2",
    scope: "school",
    classroomId: "cls-p1-a",
    classroomName: "P1 A",
    date: "2026-05-14",
    studentId: "st-1002",
    studentName: "Eric Ndayisaba",
    status: "Late",
    notes: "Arrived after assembly",
  },
  {
    id: "att-3",
    scope: "school",
    classroomId: "cls-p2-a",
    classroomName: "P2 A",
    date: "2026-05-14",
    studentId: "st-1102",
    studentName: "Claude Nsengimana",
    status: "Absent",
    notes: "No parent communication yet",
    timeRange: "07:30–15:30",
  },
  {
    id: "att-4",
    scope: "school",
    classroomId: "cls-s4-mcb",
    classroomName: "S4 MCB",
    date: "2026-05-13",
    studentId: "st-2203",
    studentName: "Diane Ingabire",
    status: "Excused",
    notes: "Medical note submitted",
  },
  {
    id: "att-5",
    scope: "school",
    classroomId: "cls-s3-a",
    classroomName: "S3 A",
    date: "2026-05-13",
    studentId: "st-2104",
    studentName: "Yvan Mugabo",
    status: "Present",
    notes: "Class captain",
    timeRange: "07:30–15:30",
  },
];

function statusPillClass(status: AttendanceStatus) {
  if (status === "Present") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "Absent") return "border-rose-200 bg-rose-50 text-rose-700";
  if (status === "Late") return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-indigo-200 bg-indigo-50 text-indigo-700";
}

function formatDateLabel(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AcademicsAttendancePage() {
  const [selectedClassroom, setSelectedClassroom] = useState<string>("");
  const [dateMode, setDateMode] = useState<"single" | "range">("single");
  const [singleDate, setSingleDate] = useState("2026-05-14");
  const [rangeStart, setRangeStart] = useState("2026-05-13");
  const [rangeEnd, setRangeEnd] = useState("2026-05-14");
  const [selectedStatus, setSelectedStatus] = useState<"All" | AttendanceStatus>("All");

  const filteredRecords = useMemo(() => {
    let rows = attendanceRecords.filter((row) => row.scope === "school");

    if (!selectedClassroom) return [];

    rows = rows.filter((row) => row.classroomId === selectedClassroom);

    if (dateMode === "single") {
      rows = rows.filter((row) => row.date === singleDate);
    } else {
      rows = rows.filter((row) => row.date >= rangeStart && row.date <= rangeEnd);
    }

    if (selectedStatus !== "All") {
      rows = rows.filter((row) => row.status === selectedStatus);
    }

    return rows;
  }, [selectedClassroom, dateMode, rangeEnd, rangeStart, selectedStatus, singleDate]);

  const groupedRows = useMemo(() => {
    const groups = new Map<string, AttendanceRecord[]>();
    for (const row of filteredRecords) {
      const key = `${row.classroomName}__${row.date}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(row);
    }
    return Array.from(groups.entries()).map(([key, rows]) => {
      const [classroomName, date] = key.split("__");
      return { key, classroomName, date, rows };
    });
  }, [filteredRecords]);

  const summary = useMemo(() => {
    const total = filteredRecords.length;
    return {
      total,
      present: filteredRecords.filter((row) => row.status === "Present").length,
      absent: filteredRecords.filter((row) => row.status === "Absent").length,
      late: filteredRecords.filter((row) => row.status === "Late").length,
      excused: filteredRecords.filter((row) => row.status === "Excused").length,
    };
  }, [filteredRecords]);

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Attendance"
        subtitle="School-level classroom attendance records with date, status, and notes. Course attendance can be layered later."
        breadcrumbs={["Academics", "Attendance"]}
        actions={
          <>
            <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
              <UserCheck2 size={13} />
              Take Attendance
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
              <Download size={13} />
              Export
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50">
              <Printer size={13} />
              Print
            </button>
          </>
        }
      />

      <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div>
            <label className="body-font text-xs text-zinc-500">Classroom</label>
            <select
              value={selectedClassroom}
              onChange={(e) => setSelectedClassroom(e.target.value)}
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
            >
              <option value="">Select classroom</option>
              {classrooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="body-font text-xs text-zinc-500">Date Mode</label>
            <select
              value={dateMode}
              onChange={(e) => setDateMode(e.target.value as "single" | "range")}
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
            >
              <option value="single">Single date</option>
              <option value="range">Date range</option>
            </select>
          </div>

          {dateMode === "single" ? (
            <div>
              <label className="body-font text-xs text-zinc-500">Date</label>
              <input
                type="date"
                value={singleDate}
                onChange={(e) => setSingleDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
              />
            </div>
          ) : (
            <>
              <div>
                <label className="body-font text-xs text-zinc-500">From</label>
                <input
                  type="date"
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
                />
              </div>
              <div>
                <label className="body-font text-xs text-zinc-500">To</label>
                <input
                  type="date"
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
                />
              </div>
            </>
          )}

          <div>
            <label className="body-font text-xs text-zinc-500">Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as "All" | AttendanceStatus)}
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700"
            >
              <option>All</option>
              <option>Present</option>
              <option>Absent</option>
              <option>Late</option>
              <option>Excused</option>
            </select>
          </div>
        </div>
      </SketchCard>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Total Students</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">{summary.total}</p>
        </SketchCard>
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Present</p>
          <p className="atlas-font mt-1 text-2xl font-black text-emerald-700">{summary.present}</p>
        </SketchCard>
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Absent</p>
          <p className="atlas-font mt-1 text-2xl font-black text-rose-700">{summary.absent}</p>
        </SketchCard>
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Late</p>
          <p className="atlas-font mt-1 text-2xl font-black text-amber-700">{summary.late}</p>
        </SketchCard>
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Excused</p>
          <p className="atlas-font mt-1 text-2xl font-black text-indigo-700">{summary.excused}</p>
        </SketchCard>
      </section>

      {!selectedClassroom ? (
        <SketchCard className="rounded-xl bg-white border border-zinc-200/70 p-8">
          <div className="flex flex-col items-center justify-center text-center">
            <CalendarDays size={20} className="text-zinc-400" />
            <p className="mt-2 text-sm font-semibold text-zinc-700">No classroom selected</p>
            <p className="mt-1 text-xs text-zinc-500">
              Select a classroom to view attendance records.
            </p>
          </div>
        </SketchCard>
      ) : groupedRows.length === 0 ? (
        <SketchCard className="rounded-xl bg-white border border-zinc-200/70 p-8">
          <div className="flex flex-col items-center justify-center text-center">
            <CalendarDays size={20} className="text-zinc-400" />
            <p className="mt-2 text-sm font-semibold text-zinc-700">
              No attendance records found
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Try changing date range, status, or classroom filters.
            </p>
          </div>
        </SketchCard>
      ) : (
        <div className="space-y-4">
          {groupedRows.map((group) => (
            <SketchCard key={group.key} className="bg-white border border-zinc-200/70 rounded-lg">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50/60 px-3 py-2">
                <span className="body-font text-sm font-semibold text-[#1A1020]">
                  {group.classroomName}
                </span>
                <span className="body-font text-xs text-zinc-500">
                  {formatDateLabel(group.date)}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-215 body-font text-sm text-left">
                  <thead>
                    <tr className="text-left text-zinc-400">
                      <th className="px-4 py-2.5 font-medium">Student</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                      <th className="px-4 py-2.5 font-medium">Time Range</th>
                      <th className="px-4 py-2.5 font-medium">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.rows.map((row) => (
                      <tr
                        key={row.id}
                        className="border-t border-zinc-100 text-[#1A1020] hover:bg-zinc-50 transition-colors"
                      >
                        <td className="px-4 py-3 font-semibold">{row.studentName}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${statusPillClass(row.status)}`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-zinc-600">{row.timeRange || "Full day"}</td>
                        <td className="px-4 py-3 text-zinc-500 max-w-72 truncate">
                          {row.notes || "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SketchCard>
          ))}
        </div>
      )}
    </div>
  );
}
