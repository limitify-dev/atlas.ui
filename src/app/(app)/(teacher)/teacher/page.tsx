"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, ClipboardCheck, School2, UserRound } from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import { api } from "@/lib/api";
import {
  getMyTeacherProfile,
  type MyTeacherProfile,
} from "@/lib/teacher-portal";

type Assignment = {
  id: string;
  status: string;
  sectionId?: string | null;
  subjectId?: string | null;
  createdBy?: string | null;
};

type AssignmentResult = { assignmentId: string };

export default function TeacherHomePage() {
  const [profile, setProfile] = useState<MyTeacherProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draftCount, setDraftCount] = useState<number | null>(null);
  const [pendingGradingCount, setPendingGradingCount] = useState<number | null>(null);

  useEffect(() => {
    getMyTeacherProfile()
      .then((p) => {
        setProfile(p);
        api
          .get<Assignment[]>("/academics/assignments")
          .then((res) => {
            const subjectIds = new Set(p.subjects.map((s) => s.id));
            const all = Array.isArray(res.data) ? res.data : [];
            const assignments = all.filter(
              (a) => !a.subjectId || subjectIds.size === 0 || subjectIds.has(a.subjectId),
            );
            const drafts = assignments.filter((a) => a.status === "DRAFT");
            const published = assignments.filter((a) => a.status === "PUBLISHED");
            setDraftCount(drafts.length);
            if (published.length === 0) {
              setPendingGradingCount(0);
              return;
            }
            Promise.allSettled(
              published.map((a) =>
                api.get<AssignmentResult[]>(`/academics/assignments/${a.id}/results`),
              ),
            ).then((results) => {
              let pending = 0;
              results.forEach((r) => {
                const count =
                  r.status === "fulfilled" && Array.isArray(r.value.data)
                    ? r.value.data.length
                    : 0;
                if (count === 0) pending++;
              });
              setPendingGradingCount(pending);
            });
          })
          .catch(() => {
            setDraftCount(0);
            setPendingGradingCount(0);
          });
      })
      .catch((err) =>
        setError(
          err instanceof Error ? err.message : "Failed to load your profile.",
        ),
      )
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <p className="body-font p-4 text-sm text-zinc-400 sm:p-6">
        Loading your portal…
      </p>
    );
  }

  if (error || !profile) {
    return (
      <div className="p-4 sm:p-6">
        <SketchCard className="rounded-xl border border-zinc-200/70 bg-white p-10 text-center">
          <UserRound size={22} className="mx-auto mb-3 text-zinc-300" />
          <p className="body-font text-sm font-semibold text-zinc-600">
            {error ?? "No teacher profile found."}
          </p>
          <p className="body-font mt-1 text-xs text-zinc-400">
            Ask an administrator to link your account to a teacher record.
          </p>
        </SketchCard>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* Greeting */}
      <div>
        <h1 className="atlas-font text-2xl font-black tracking-tight text-[#1A1020]">
          Welcome, {profile.firstName}
        </h1>
        <p className="body-font mt-1 text-sm text-zinc-500">
          {profile.department || "Teacher"}
          {profile.specialization ? ` · ${profile.specialization}` : ""}
          {profile.teacherId ? ` · ${profile.teacherId}` : ""}
        </p>
      </div>

      {/* Stats */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">My Classes</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
            {profile.sections.length}
          </p>
        </SketchCard>
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">My Subjects</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
            {profile.subjects.length}
          </p>
        </SketchCard>
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Draft Assignments</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
            {draftCount ?? "—"}
          </p>
        </SketchCard>
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Pending Grading</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
            {pendingGradingCount ?? "—"}
          </p>
        </SketchCard>
      </section>

      {/* Quick link */}
      <section className="grid gap-3 sm:grid-cols-2">
        <Link href="/teacher/grading">
          <SketchCard className="rounded-xl bg-white p-4 hover:border-[#427AB5]/30 transition-colors cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF4FB] text-[#406AAF]">
                <ClipboardCheck size={16} />
              </div>
              <div>
                <p className="body-font text-sm font-semibold text-[#1A1020]">Grade Students</p>
                <p className="body-font text-xs text-zinc-400">Enter term grades for your classes</p>
              </div>
            </div>
          </SketchCard>
        </Link>
      </section>

      {/* My classes — primary navigation to classroom assignments */}
      <SketchCard>
        <div className="mb-3 flex items-center gap-2">
          <School2 size={15} className="text-[#406AAF]" />
          <h2 className="atlas-font text-sm font-black text-[#1A1020]">
            My Classes
          </h2>
        </div>
        {profile.sections.length === 0 ? (
          <p className="body-font text-xs text-zinc-400">
            You have not been assigned to any classrooms yet.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {profile.sections.map((s) => (
              <div
                key={s.id}
                className="rounded-lg border border-zinc-200 bg-zinc-50/60 px-3 py-2.5"
              >
                <p className="body-font text-sm font-semibold text-[#1A1020]">
                  {s.grade?.code ? `${s.grade.code} ` : ""}
                  {s.name}
                </p>
                <p className="body-font text-[11px] text-zinc-500">
                  {s.grade?.name ?? "—"}
                  {s.isPrimary ? " · Class teacher" : ""}
                </p>
              </div>
            ))}
          </div>
        )}
      </SketchCard>

      {/* My subjects */}
      <SketchCard>
        <div className="mb-3 flex items-center gap-2">
          <BookOpen size={15} className="text-[#406AAF]" />
          <h2 className="atlas-font text-sm font-black text-[#1A1020]">
            My Subjects
          </h2>
        </div>
        {profile.subjects.length === 0 ? (
          <p className="body-font text-xs text-zinc-400">
            You have not been assigned to any subjects yet.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {profile.subjects.map((s) => (
              <span
                key={s.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF4FB] px-3 py-1.5 body-font text-xs font-semibold text-[#406AAF]"
              >
                <BookOpen size={11} /> {s.name}
                <span className="text-[#406AAF]/60">
                  · {s.grade?.name ?? s.code}
                </span>
              </span>
            ))}
          </div>
        )}
      </SketchCard>
    </div>
  );
}
