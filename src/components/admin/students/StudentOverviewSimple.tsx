"use client";

import { useEffect, useRef, useState } from "react";
import {
  CalendarCheck2,
  Camera,
  Loader2,
  Pencil,
  UserRound,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { updateStudent } from "@/lib/students";
import EditStudentDrawer, { type EditableStudent } from "./EditStudentDrawer";

type ParentContact = {
  id?: string;
  userId?: string;
  firstName: string;
  lastName: string;
  relationship?: string;
  email?: string;
  phone?: string;
  isPrimary?: boolean;
};

export type StudentProfile = {
  id: string;
  studentId: string;
  firstName: string;
  lastName: string;
  photoUrl?: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  program?: "BOARDING" | "DAY" | null;
  nationality?: string;
  address?: string;
  admissionDate?: string;
  grade?: { id?: string; name?: string };
  section?: { id?: string; name?: string };
  gradeName?: string;
  sectionName?: string;
  parents?: ParentContact[];
};

type AttendanceSummary = {
  attendanceRate: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  totalDays: number;
};

function formatDate(value?: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="body-font text-[11px] uppercase tracking-wide text-zinc-400">
        {label}
      </dt>
      <dd className="body-font mt-1 text-sm text-zinc-700">{value || "—"}</dd>
    </div>
  );
}

export default function StudentOverviewSimple({
  student,
  onUpdated,
}: {
  student: StudentProfile;
  onUpdated?: (updated: StudentProfile) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [attendance, setAttendance] = useState<AttendanceSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<AttendanceSummary>(`/attendance/analytics/student/${student.id}`, {
        period: "term",
      })
      .then((response) => setAttendance(response.data))
      .catch(() => setAttendance(null))
      .finally(() => setLoading(false));
  }, [student.id]);

  const classroom =
    [
      student.grade?.name ?? student.gradeName,
      student.section?.name ?? student.sectionName,
    ]
      .filter(Boolean)
      .join(" · ") || "No classroom";

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("photo", file);
      const updated = await updateStudent(student.id, fd);
      onUpdated?.({ ...student, ...updated });
    } catch {
      // keep the current photo on failure
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-zinc-200/80 bg-white px-5 py-5 sm:px-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="relative h-20 w-20 shrink-0">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-[#EEF4FC] text-[#406AAF]">
              {student.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={student.photoUrl}
                  alt={`${student.firstName} ${student.lastName}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserRound size={30} />
              )}
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-[#406AAF] text-white shadow hover:bg-[#3059a0] disabled:opacity-60"
              aria-label="Change photo"
            >
              {uploading ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Camera size={13} />
              )}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoChange}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="atlas-font text-2xl font-black tracking-tight text-[#1A1020]">
                  {student.firstName} {student.lastName}
                </h1>
                <p className="body-font mt-1 text-sm text-zinc-500">
                  {student.studentId} · {classroom}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowEdit(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                >
                  <Pencil size={12} /> Edit
                </button>
                <span className="body-font rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  Active student
                </span>
              </div>
            </div>

            <dl className="mt-5 grid gap-x-6 gap-y-4 border-t border-zinc-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
              <Detail
                label="Date of birth"
                value={formatDate(student.dateOfBirth)}
              />
              <Detail
                label="Gender"
                value={
                  student.gender
                    ? student.gender.charAt(0) +
                      student.gender.slice(1).toLowerCase()
                    : "—"
                }
              />
              <Detail
                label="Program"
                value={
                  student.program === "BOARDING"
                    ? "Boarding"
                    : student.program === "DAY"
                      ? "Day"
                      : "—"
                }
              />
              <Detail
                label="Admission"
                value={formatDate(student.admissionDate)}
              />
              <Detail
                label="Contact"
                value={student.email ?? student.phone ?? "—"}
              />
            </dl>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-zinc-100 pt-4">
          <span className="body-font inline-flex items-center gap-2 text-xs font-semibold text-zinc-600">
            <UsersRound size={14} className="text-[#406AAF]" />
            Parents
          </span>
          {(student.parents ?? []).length === 0 ? (
            <span className="body-font text-xs text-zinc-400">
              No parent linked
            </span>
          ) : (
            student.parents?.map((parent) => (
              <span
                key={
                  parent.id ??
                  parent.userId ??
                  `${parent.firstName}-${parent.lastName}`
                }
                className="body-font text-xs text-zinc-600"
              >
                {parent.firstName} {parent.lastName}
                {parent.relationship ? ` · ${parent.relationship}` : ""}
              </span>
            ))
          )}
          <Link
            href="/parents"
            className="body-font ml-auto text-xs font-semibold text-[#406AAF] hover:underline"
          >
            View parents
          </Link>
        </div>
      </section>

      <section className="overflow-hidden bg-white">
        <div className="border-b border-zinc-100 px-5 py-4 sm:px-6">
          <h2 className="atlas-font text-lg font-black text-[#1A1020]">
            Student overview
          </h2>
          <p className="body-font mt-1 text-xs text-zinc-500">
            The important information only.
          </p>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-2">
            <CalendarCheck2 size={17} className="text-emerald-600" />
            <h3 className="body-font text-sm font-semibold text-[#1A1020]">
              Attendance
            </h3>
          </div>
          <p className="atlas-font mt-4 text-3xl font-black text-[#1A1020]">
            {loading ? "—" : `${attendance?.attendanceRate ?? 0}%`}
          </p>
          <p className="body-font mt-1 text-xs text-zinc-500">
            {attendance
              ? `${attendance.presentDays} present · ${attendance.absentDays} absent · ${attendance.lateDays} late`
              : "No attendance recorded"}
          </p>
        </div>
      </section>

      {showEdit && (
        <EditStudentDrawer
          student={student as unknown as EditableStudent}
          onClose={() => setShowEdit(false)}
          onSuccess={(updated) => {
            setShowEdit(false);
            if (updated)
              onUpdated?.({
                ...student,
                ...(updated as Partial<StudentProfile>),
              });
          }}
        />
      )}
    </div>
  );
}
