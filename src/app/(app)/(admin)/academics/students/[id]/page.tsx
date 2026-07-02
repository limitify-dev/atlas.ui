'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api';
import StudentBioSketch from '@/components/admin/students/StudentBioSketch';
import StudentsSectionSketch from '@/components/admin/students/StudentsSectionSketch';

export default function AcademicsStudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [student, setStudent] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    params.then(({ id }) => {
      api
        .get<any>(`/students/${id}`)
        .then((res) => setStudent(res.data))
        .catch(() => setError('Failed to load student.'))
        .finally(() => setIsLoading(false));
    });
  }, [params]);

  if (isLoading) {
    return (
      <div className="p-6">
        <p className="body-font text-sm text-zinc-400">Loading student…</p>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="p-6 space-y-3">
        <Link
          href="/academics/students"
          className="inline-flex items-center gap-1.5 body-font text-sm text-zinc-400 hover:text-[#1A1020] transition-colors"
        >
          <ChevronLeft size={15} /> Back to Students
        </Link>
        <p className="body-font text-sm text-zinc-500">{error ?? 'Student not found.'}</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <Link
        href="/academics/students"
        className="inline-flex items-center gap-1.5 body-font text-sm text-zinc-400 hover:text-[#1A1020] transition-colors"
      >
        <ChevronLeft size={15} /> Back to Students
      </Link>

      <div className="grid gap-4 xl:items-start xl:grid-cols-[330px_minmax(0,1fr)]">
        <aside className="min-w-0 xl:sticky xl:top-6 xl:self-start">
          <StudentBioSketch student={student} onUpdated={setStudent} />
        </aside>
        <section className="min-w-0">
          <StudentsSectionSketch student={student} />
        </section>
      </div>
    </div>
  );
}
