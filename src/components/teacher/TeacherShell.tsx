"use client";

import Image from "next/image";
import { LogOut } from "lucide-react";
import Logo from "@/assets/common/atlas-icon.png";
import AdminShell from "@/components/admin/AdminShell";
import { useAuth } from "@/context/AuthContext";

/**
 * Portal shell for the teacher route group.
 *
 * The teacher portal is a single screen — the campus attendance board — so
 * teachers get no sidebar and no nav, just a slim header with a sign-out
 * button. Admins / staff previewing a teacher page keep the full admin shell.
 */
export default function TeacherShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();

  if (user && user.role !== "TEACHER") {
    return <AdminShell>{children}</AdminShell>;
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#F8FAFD]">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <Image
            src={Logo}
            alt="Atlas"
            width={26}
            height={26}
            className="rounded-lg bg-white p-1 ring-1 ring-zinc-200"
          />
          <span className="atlas-brand text-lg text-[#1A1020]">Atlas</span>
        </div>
        <div className="flex items-center gap-3">
          {user?.name ? (
            <span className="hidden body-font text-xs text-zinc-500 sm:inline">
              {user.name}
            </span>
          ) : null}
          <button
            onClick={() => logout()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
          >
            <LogOut size={13} /> Sign out
          </button>
        </div>
      </header>
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
