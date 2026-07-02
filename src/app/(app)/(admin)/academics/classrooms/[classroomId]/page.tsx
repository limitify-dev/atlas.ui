"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, BookOpen, UserRound, FileText, BarChart3 } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { api } from "@/lib/api";
import { getAssignments, getGradeSheet } from "@/lib/assignments";
import type { Section } from "@/lib/classrooms";
import type { Student } from "@/lib/students";
import type { Assignment, StudentGrade } from "@/lib/assignments";

export default function ClassroomDetailPage({
  params,
}: {
  params: Promise<{ classroomId: string }>;
}) {
  const searchParams = useSearchParams();
  const promotionId = searchParams.get("promotionId") ?? "";

  const [classroomId, setClassroomId] = useState<string>("");
  const [section, setSection] = useState<Section | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [promotionName, setPromotionName] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    params.then(({ classroomId: id }) => setClassroomId(id));
  }, [params]);

  useEffect(() => {
    if (!classroomId) return;
    let isMounted = true;

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const studentQuery: Record<string, string | number | undefined> = {
          sectionId: classroomId,
          page: 1,
          limit: 200,
        };
        if (promotionId) studentQuery.promotionId = promotionId;

        const [sectionRes, studentsRes] = await Promise.all([
          api.get<Section>(`/sections/${classroomId}`),
          api.get<Student[]>("/students", studentQuery),
        ]);
        if (!isMounted) return;

        const sectionData = sectionRes.data;
        setSection(sectionData);

        // Capture the promotion name from the section's promotion relation if available
        const sectionPromotion = (sectionData as any)?.promotion as
          | { id: string; name: string }
          | null
          | undefined;
        if (sectionPromotion?.name) setPromotionName(sectionPromotion.name);

        const raw = studentsRes.data as unknown as {
          data?: { items?: Student[]; data?: Student[] } | Student[];
        };
        const inner = raw?.data ?? raw;
        const list: Student[] = Array.isArray(inner)
          ? inner
          : ((inner as any)?.items ?? (inner as any)?.data ?? []);
        setStudents(list);
      } catch (err) {
        if (!isMounted) return;
        setError(
          err instanceof Error ? err.message : "Failed to load classroom",
        );
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchData();
    return () => {
      isMounted = false;
    };
  }, [classroomId, promotionId]);

  const backHref = promotionId
    ? `/academics/classrooms?promotionId=${promotionId}`
    : "/academics/classrooms";

  const totalMale = students.filter((s) => s.gender === "MALE").length;
  const totalFemale = students.filter((s) => s.gender === "FEMALE").length;
  const malePct =
    students.length > 0 ? Math.round((totalMale / students.length) * 100) : 0;
  const femalePct = students.length > 0 ? 100 - malePct : 0;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1 text-sm text-zinc-600 hover:text-zinc-900"
        >
          <ArrowLeft size={14} /> Back to Classrooms
        </Link>
        <p className="text-sm text-zinc-400">Loading...</p>
      </div>
    );
  }

  if (error || !section) {
    return (
      <div className="space-y-4">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1 text-sm text-zinc-600 hover:text-zinc-900"
        >
          <ArrowLeft size={14} /> Back to Classrooms
        </Link>
        <p className="text-sm text-zinc-600">
          {error ?? "Classroom not found."}
        </p>
      </div>
    );
  }

  const gradeCode = (section as any).grade?.code ?? "";
  // Full class name, e.g. "S1A", "S4MPG"
  const classroomName = gradeCode ? `${gradeCode}${section.name}` : section.name;
  const classTeacher = (section as any).classes?.find(
    (c: any) => c.isPrimary,
  )?.teacher;
  const teacherName = classTeacher
    ? `${classTeacher.firstName} ${classTeacher.lastName}`.trim()
    : section.teacherName ?? "—";
  const cohortName =
    promotionName || ((section as any)?.promotion?.name as string | undefined);

  return (
    <div className="space-y-5">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1 text-sm text-zinc-600 hover:text-zinc-900"
      >
        <ArrowLeft size={14} /> Back to Classrooms
      </Link>

      <AcademicsSectionHeader
        title={classroomName}
        subtitle={`Student roster for ${classroomName}. Teacher: ${teacherName}.${cohortName ? ` Academic Year: ${cohortName}.` : ""}`}
        breadcrumbs={["Academics", "Classrooms", classroomName]}
      />

      {/* Cohort badge */}
      {cohortName && (
        <div className="flex items-center gap-2 rounded-xl bg-[#EEF4FB] px-4 py-2.5">
          <BookOpen size={13} className="text-[#406AAF] shrink-0" />
          <p className="body-font text-xs font-semibold text-[#1A1020]">
            Viewing cohort: <span className="text-[#406AAF]">{cohortName}</span>
          </p>
          <Link
            href={`/academics/classrooms/${classroomId}`}
            className="ml-auto body-font text-[10px] text-zinc-400 hover:text-zinc-600"
          >
            View all students
          </Link>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-5">
        <div>
          <p className="body-font text-xs text-zinc-400 mb-0.5">
            {cohortName ? `Students in ${cohortName}` : "Total Students"}
          </p>
          <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
            {students.length}
          </p>
        </div>
        <div className="h-10 w-px bg-zinc-200" />
        <div className="space-y-1.5">
          <div className="flex items-center gap-4 body-font text-xs">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#406AAF]" />
              <span className="text-zinc-500">Male</span>
              <span className="font-semibold text-[#1A1020]">{totalMale}</span>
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

      <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
            Student Directory
          </h3>
          <p className="body-font text-xs text-zinc-400">
            {students.length} student{students.length !== 1 ? "s" : ""}
            {cohortName ? ` · ${cohortName}` : ` in ${classroomName}`}
          </p>
        </div>
        {students.length === 0 ? (
          <div className="py-8 text-center">
            <p className="body-font text-sm text-zinc-400">
              {cohortName
                ? `No students from ${cohortName} in this classroom.`
                : "No students enrolled in this classroom."}
            </p>
            {cohortName && (
              <Link
                href={`/academics/classrooms/${classroomId}`}
                className="mt-2 inline-block body-font text-xs text-[#406AAF] hover:underline"
              >
                View all students regardless of cohort
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-170 body-font text-sm text-left">
              <thead>
                <tr className="text-left text-zinc-400">
                  <th className="px-4 py-3 font-medium">Student</th>
                  <th className="px-4 py-3 font-medium">Student ID</th>
                  <th className="px-4 py-3 font-medium">Gender</th>
                  <th className="px-4 py-3 font-medium">Admission Date</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr
                    key={student.id}
                    className="border-t border-zinc-100 text-[#1A1020] hover:bg-zinc-50 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#406AAF] text-white">
                          <UserRound size={14} strokeWidth={2.2} />
                        </div>
                        <span className="font-semibold text-[#1A1020] leading-tight">
                          {student.firstName} {student.lastName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-zinc-500 font-mono text-xs">
                      {student.studentId}
                    </td>
                    <td className="px-4 py-3 text-zinc-500 capitalize">
                      {(student.gender ?? "—").toLowerCase()}
                    </td>
                    <td className="px-4 py-3 text-zinc-500">
                      {student.admissionDate
                        ? new Date(student.admissionDate).toLocaleDateString(
                            "en-GB",
                            { day: "numeric", month: "short", year: "numeric" },
                          )
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${student.status === "ACTIVE" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-zinc-200 bg-zinc-50 text-zinc-500"}`}
                      >
                        {student.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SketchCard>
    </div>
  );
}
