import Link from "next/link";
import { ArrowLeft, UserRound } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import {
  CLASSROOMS,
  STUDENTS,
} from "@/components/admin/academics/classrooms/mockData";

export default async function ClassroomDetailPage({
  params,
}: {
  params: Promise<{ classroomId: string }>;
}) {
  const { classroomId } = await params;
  const classroom = CLASSROOMS.find((room) => room.id === classroomId);
  const students = STUDENTS.filter(
    (student) => student.classroomId === classroomId,
  );
  const totalMale = students.filter(
    (student) => student.gender === "Male",
  ).length;
  const totalFemale = students.filter(
    (student) => student.gender === "Female",
  ).length;
  const malePct =
    students.length > 0 ? Math.round((totalMale / students.length) * 100) : 0;
  const femalePct = students.length > 0 ? 100 - malePct : 0;

  if (!classroom) {
    return (
      <div className="space-y-4">
        <Link
          href="/academics/classrooms"
          className="inline-flex items-center gap-1 text-sm text-zinc-600 hover:text-zinc-900"
        >
          <ArrowLeft size={14} /> Back to Classrooms
        </Link>
        <p className="text-sm text-zinc-600">Classroom not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Link
        href="/academics/classrooms"
        className="inline-flex items-center gap-1 text-sm text-zinc-600 hover:text-zinc-900"
      >
        <ArrowLeft size={14} /> Back to Classrooms
      </Link>

      <AcademicsSectionHeader
        title={classroom.name}
        subtitle={`Student roster for ${classroom.name}. Teacher: ${classroom.teacher}.`}
        breadcrumbs={["Academics", "Classrooms", classroom.name]}
      />

      <div className="flex flex-wrap items-center gap-5">
        <div>
          <p className="body-font text-xs text-zinc-400 mb-0.5">
            Total Students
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
            {students.length} students in {classroom.name}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-170 body-font text-sm text-left">
            <thead>
              <tr className="text-left text-zinc-400">
                <th className="px-4 py-3 font-medium">Student</th>
                <th className="px-4 py-3 font-medium">Card Number</th>
                <th className="px-4 py-3 font-medium">School ID</th>
                <th className="px-4 py-3 font-medium">Gender</th>
                <th className="px-4 py-3 font-medium">Section</th>
                <th className="px-4 py-3 font-medium">Admission Date</th>
                <th className="px-4 py-3 font-medium">Address</th>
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
                        {student.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-zinc-500">{`ST-${student.id}-${student.className}${student.section[0]}`}</td>
                  <td className="px-4 py-3 text-zinc-500">#{student.id}</td>
                  <td className="px-4 py-3 text-zinc-500">{student.gender}</td>
                  <td className="px-4 py-3 text-zinc-500">{student.section}</td>
                  <td className="px-4 py-3 text-zinc-500">
                    {student.admissionDate}
                  </td>
                  <td className="px-4 py-3 text-zinc-400 max-w-40 truncate">
                    {student.address}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SketchCard>
    </div>
  );
}
