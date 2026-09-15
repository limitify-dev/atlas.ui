"use client";

import { useEffect, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import StudentOverviewSimple, {
  type StudentProfile,
} from "@/components/admin/students/StudentOverviewSimple";

/**
 * Shared student detail page. Reachable from both the admin Students list
 * (/students) and the Academics Students list (/academics/students, which
 * redirects here) — it is not nested inside any module layout.
 */
export default function StudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    params.then(({ id }) => {
      api
        .get<StudentProfile>(`/students/${id}`)
        .then((res) => setStudent(res.data))
        .catch(() => setError("Failed to load student."))
        .finally(() => setIsLoading(false));
    });
  }, [params]);

  const back = () => router.back();

  if (isLoading) {
    return (
      <div className="p-6">
        <p className="body-font text-sm text-zinc-400">Loading student…</p>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="space-y-3 p-6">
        <button
          onClick={back}
          className="inline-flex items-center gap-1.5 body-font text-sm text-zinc-400 transition-colors hover:text-[#1A1020]"
        >
          <ChevronLeft size={15} /> Back to Students
        </button>
        <p className="body-font text-sm text-zinc-500">
          {error ?? "Student not found."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <button
        onClick={back}
        className="inline-flex items-center gap-1.5 body-font text-sm text-zinc-400 transition-colors hover:text-[#1A1020]"
      >
        <ChevronLeft size={15} /> Back to Students
      </button>

      <StudentOverviewSimple student={student} onUpdated={setStudent} />
    </div>
  );
}
