"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarCheck2,
  CircleDollarSign,
  GraduationCap,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";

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
  nationality?: string;
  address?: string;
  admissionDate?: string;
  grade?: { name?: string };
  section?: { name?: string };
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

type ConductRecord = {
  id: string;
  incidentStatus: string;
  description?: string;
  date?: string;
};

type Invoice = {
  id: string;
  amount: number | string;
  amountPaid?: number | string | null;
  currency?: string;
  status: string;
};

type StudentGrade = {
  id: string;
  term: string;
  percentage: number;
  subject?: { name?: string };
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
}: {
  student: StudentProfile;
}) {
  const [attendance, setAttendance] = useState<AttendanceSummary | null>(null);
  const [conduct, setConduct] = useState<ConductRecord[]>([]);
  const [conductTotal, setConductTotal] = useState(0);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [grades, setGrades] = useState<StudentGrade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api
        .get<AttendanceSummary>(
          `/attendance/analytics/student/${student.id}`,
          { period: "term" },
        )
        .then((response) => response.data)
        .catch(() => null),
      api
        .get<ConductRecord[]>("/conduct/records", {
          studentId: student.id,
          page: 1,
          limit: 5,
        })
        .then((response) => ({
          data: response.data ?? [],
          total: response.total ?? 0,
        }))
        .catch(() => ({ data: [], total: 0 })),
      api
        .get<Invoice[]>("/finance/invoices", {
          studentId: student.id,
          page: 1,
          limit: 200,
        })
        .then((response) => response.data ?? [])
        .catch(() => []),
      api
        .get<StudentGrade[]>("/academics/grades", { studentId: student.id })
        .then((response) => response.data ?? [])
        .catch(() => []),
    ])
      .then(([attendanceData, conductData, invoiceData, gradeData]) => {
        setAttendance(attendanceData);
        setConduct(conductData.data ?? []);
        setConductTotal(conductData.total ?? 0);
        setInvoices(invoiceData);
        setGrades(gradeData);
      })
      .finally(() => setLoading(false));
  }, [student.id]);

  const finance = useMemo(() => {
    const activeInvoices = invoices.filter(
      (invoice) => invoice.status !== "CANCELLED",
    );
    const billed = activeInvoices.reduce(
      (sum, invoice) => sum + Number(invoice.amount || 0),
      0,
    );
    const paid = activeInvoices.reduce(
      (sum, invoice) => sum + Number(invoice.amountPaid || 0),
      0,
    );
    return {
      billed,
      paid,
      balance: Math.max(0, billed - paid),
      currency: activeInvoices[0]?.currency ?? "RWF",
    };
  }, [invoices]);

  const gradeSummary = useMemo(() => {
    if (grades.length === 0) return { average: null, term: "", count: 0 };
    const latestTerm = grades[0]?.term ?? "";
    const latestGrades = grades.filter((grade) => grade.term === latestTerm);
    const average =
      latestGrades.reduce((sum, grade) => sum + grade.percentage, 0) /
      latestGrades.length;
    return { average, term: latestTerm, count: latestGrades.length };
  }, [grades]);

  const classroom =
    [student.grade?.name ?? student.gradeName, student.section?.name ?? student.sectionName]
      .filter(Boolean)
      .join(" · ") || "No classroom";
  const activeConduct = conduct.filter(
    (record) => record.incidentStatus === "ACTIVE",
  ).length;

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-zinc-200/80 bg-white px-5 py-5 sm:px-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#EEF4FC] text-[#406AAF]">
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
              <span className="body-font rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Active student
              </span>
            </div>

            <dl className="mt-5 grid gap-x-6 gap-y-4 border-t border-zinc-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
              <Detail label="Date of birth" value={formatDate(student.dateOfBirth)} />
              <Detail
                label="Gender"
                value={
                  student.gender
                    ? student.gender.charAt(0) +
                      student.gender.slice(1).toLowerCase()
                    : "—"
                }
              />
              <Detail label="Admission" value={formatDate(student.admissionDate)} />
              <Detail label="Contact" value={student.email ?? student.phone ?? "—"} />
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
                key={parent.id ?? parent.userId ?? `${parent.firstName}-${parent.lastName}`}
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

        <div className="grid md:grid-cols-2">
          <div className="border-b border-zinc-100 p-5 md:border-r">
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

          <div className="border-b border-zinc-100 p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck size={17} className="text-amber-600" />
              <h3 className="body-font text-sm font-semibold text-[#1A1020]">
                Discipline
              </h3>
            </div>
            <p className="atlas-font mt-4 text-3xl font-black text-[#1A1020]">
              {loading ? "—" : activeConduct}
            </p>
            <p className="body-font mt-1 text-xs text-zinc-500">
              {conductTotal === 0
                ? "No conduct cases"
                : `${conductTotal} total record${conductTotal === 1 ? "" : "s"} · ${activeConduct} active`}
            </p>
          </div>

          <div className="border-b border-zinc-100 p-5 md:border-b-0 md:border-r">
            <div className="flex items-center gap-2">
              <CircleDollarSign size={17} className="text-[#406AAF]" />
              <h3 className="body-font text-sm font-semibold text-[#1A1020]">
                Finance
              </h3>
            </div>
            <p className="atlas-font mt-4 text-3xl font-black text-[#1A1020]">
              {loading
                ? "—"
                : `${finance.balance.toLocaleString()} ${finance.currency}`}
            </p>
            <p className="body-font mt-1 text-xs text-zinc-500">
              Outstanding · {finance.paid.toLocaleString()} paid
            </p>
          </div>

          <div className="p-5">
            <div className="flex items-center gap-2">
              <GraduationCap size={17} className="text-violet-600" />
              <h3 className="body-font text-sm font-semibold text-[#1A1020]">
                Grades
              </h3>
            </div>
            <p className="atlas-font mt-4 text-3xl font-black text-[#1A1020]">
              {loading
                ? "—"
                : gradeSummary.average === null
                  ? "—"
                  : `${gradeSummary.average.toFixed(1)}%`}
            </p>
            <p className="body-font mt-1 text-xs text-zinc-500">
              {gradeSummary.count > 0
                ? `${gradeSummary.count} subjects · ${gradeSummary.term}`
                : "No grades recorded"}
            </p>
          </div>
        </div>
      </section>

    </div>
  );
}
