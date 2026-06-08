"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, UserRound } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { api } from "@/lib/api";
import type { Section } from "@/lib/classrooms";
import type { Student } from "@/lib/students";

export default function ClassroomDetailPage({
  params,
}: {
  params: Promise<{ classroomId: string }>;
}) {
  const [classroomId, setClassroomId] = useState<string>("");
  const [section, setSection] = useState<Section | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    params.then(({ classroomId: id }) => {
      setClassroomId(id);
    });
  }, [params]);

  useEffect(() => {
    if (!classroomId) return;
    let isMounted = true;

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [sectionRes, studentsRes] = await Promise.all([
          api.get<Section>(`/sections/${classroomId}`),
          api.get<Student[]>("/students", { sectionId: classroomId, page: 1, limit: 200 }),
        ]);
        if (!isMounted) return;
        setSection(sectionRes.data);
        setStudents((studentsRes.data as unknown as { data?: Student[] })?.data ?? (studentsRes.data as Student[]) ?? []);
      } catch (err) {
        if (!isMounted) return;
        setError(err instanceof Error ? err.message : "Failed to load classroom");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchData();
    return () => { isMounted = false; };
  }, [classroomId]);

  const totalMale = students.filter((s) => s.gender === "MALE").length;
  const totalFemale = students.filter((s) => s.gender === "FEMALE").length;
  const malePct = students.length > 0 ? Math.round((totalMale / students.length) * 100) : 0;
  const femalePct = students.length > 0 ? 100 - malePct : 0;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Link
          href="/academics/classrooms"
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
          href="/academics/classrooms"
          className="inline-flex items-center gap-1 text-sm text-zinc-600 hover:text-zinc-900"
        >
          <ArrowLeft size={14} /> Back to Classrooms
        </Link>
        <p className="text-sm text-zinc-600">{error ?? "Classroom not found."}</p>
      </div>
    );
  }

  const classroomName = section.name;
  const teacherName = section.teacherName ?? "—";

  return (
    <div className="space-y-5">
      <Link
        href="/academics/classrooms"
        className="inline-flex items-center gap-1 text-sm text-zinc-600 hover:text-zinc-900"
      >
        <ArrowLeft size={14} /> Back to Classrooms
      </Link>

      <AcademicsSectionHeader
        title={classroomName}
        subtitle={`Student roster for ${classroomName}. Teacher: ${teacherName}.`}
        breadcrumbs={["Academics", "Classrooms", classroomName]}
      />

      <div className="flex flex-wrap items-center gap-5">
        <div>
          <p className="body-font text-xs text-zinc-400 mb-0.5">Total Students</p>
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
              <span className="font-semibold text-[#1A1020]">{totalFemale}</span>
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
            {students.length} students in {classroomName}
          </p>
        </div>
        {students.length === 0 ? (
          <p className="body-font text-sm text-zinc-400 py-6 text-center">No students enrolled in this classroom.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-170 body-font text-sm text-left">
              <thead>
                <tr className="text-left text-zinc-400">
                  <th className="px-4 py-3 font-medium">Student</th>
                  <th className="px-4 py-3 font-medium">Student ID</th>
                  <th className="px-4 py-3 font-medium">Gender</th>
                  <th className="px-4 py-3 font-medium">Section</th>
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
                    <td className="px-4 py-3 text-zinc-500 font-mono text-xs">{student.studentId}</td>
                    <td className="px-4 py-3 text-zinc-500 capitalize">{(student.gender ?? "—").toLowerCase()}</td>
                    <td className="px-4 py-3 text-zinc-500">{student.sectionName ?? section.name}</td>
                    <td className="px-4 py-3 text-zinc-500">
                      {student.admissionDate
                        ? new Date(student.admissionDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${student.status === "ACTIVE" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-zinc-200 bg-zinc-50 text-zinc-500"}`}>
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
