"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Mail,
  MessageSquareText,
  Phone,
  Search,
  UserRound,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import {
  getParentDirectory,
  type ParentDirectoryEntry,
} from "@/lib/parents";
import SketchCard from "@/components/admin/common/SketchCard";
import AcademicsSectionHeader from "../academics/shared/AcademicsSectionHeader";

const PAGE_SIZE = 15;

function initials(firstName: string, lastName: string) {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

function pageWindow(current: number, total: number) {
  if (total <= 5) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  return [...pages]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);
}

export default function ParentsManagement() {
  const [parents, setParents] = useState<ParentDirectoryEntry[]>([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      getParentDirectory(page, PAGE_SIZE, query)
        .then((response) => {
          setParents(response.items);
          setTotal(response.total);
          setTotalPages(response.totalPages);
        })
        .catch(() => setError("Unable to load the parent directory."))
        .finally(() => setLoading(false));
    }, query ? 250 : 0);

    return () => window.clearTimeout(timer);
  }, [page, query]);

  const linkedChildren = new Set(
    parents.flatMap((parent) => parent.children.map((child) => child.id)),
  ).size;

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* Page header */}
      <AcademicsSectionHeader
        title="Parents"
        subtitle="View parent contacts and the children linked to them."
        breadcrumbs={["Dashboard", "Parents"]}
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          <div>
            <p className="body-font text-xs text-zinc-400 mb-0.5">
              Total Parents
            </p>
            <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
              {loading ? "—" : total}
            </p>
          </div>
          <div className="h-10 w-px bg-zinc-200" />
          <div>
            <p className="body-font text-xs text-zinc-400 mb-0.5">
              Children Shown
            </p>
            <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
              {loading ? "—" : linkedChildren}
            </p>
          </div>
        </div>
      </div>

      {/* Directory card */}
      <SketchCard className="bg-white border border-zinc-200/70 rounded-lg">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">
            Parent Directory
          </h3>
          <p className="body-font text-xs text-zinc-400">
            {parents.length === 0
              ? "No parents shown"
              : `${(page - 1) * PAGE_SIZE + 1}–${Math.min(
                  page * PAGE_SIZE,
                  total,
                )} of ${total}`}
          </p>
        </div>

        {/* Filters */}
        <div className="mb-5 grid gap-2 sm:grid-cols-[1fr]">
          <label className="relative block w-full">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search parents or children…"
              className="body-font w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#406AAF] focus:bg-white transition-all placeholder:text-zinc-400"
            />
          </label>
        </div>

        {loading ? (
          <div className="divide-y divide-zinc-100">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-24 animate-pulse bg-zinc-50/60" />
            ))}
          </div>
        ) : error ? (
          <p className="body-font py-12 text-center text-sm text-rose-500">
            {error}
          </p>
        ) : parents.length === 0 ? (
          <div className="py-14 text-center">
            <UsersRound size={28} className="mx-auto text-zinc-300" />
            <p className="body-font mt-3 text-sm font-semibold text-zinc-600">
              {query ? "No matching parents" : "No parents registered"}
            </p>
            <p className="body-font mt-1 text-xs text-zinc-400">
              Parent profiles appear here when they are linked to a student.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {parents.map((parent) => (
              <article
                key={parent.id}
                className="grid gap-4 py-4 lg:grid-cols-[minmax(220px,0.8fr)_minmax(300px,1.2fr)_auto] lg:items-center"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="atlas-font flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF4FC] text-xs font-black text-[#406AAF]">
                    {initials(parent.firstName, parent.lastName)}
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={`/parents/${parent.id}`}
                      className="body-font block truncate text-sm atlas-font font-black text-[#1A1020] hover:text-[#406AAF]"
                    >
                      {parent.firstName} {parent.lastName}
                    </Link>
                    <p className="body-font mt-0.5 truncate text-xs text-zinc-400">
                      {[parent.relationship, parent.occupation]
                        .filter(Boolean)
                        .join(" · ") || "Parent / guardian"}
                    </p>
                    <p className="body-font mt-1 truncate text-xs text-zinc-500">
                      {parent.phone ?? parent.email ?? "No contact details"}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="body-font mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    {parent.children.length} child
                    {parent.children.length === 1 ? "" : "ren"}
                  </p>
                  {parent.children.length === 0 ? (
                    <p className="body-font text-xs text-zinc-400">
                      No child linked
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {parent.children.map((child) => (
                        <Link
                          key={child.id}
                          href={`/academics/students/${child.id}`}
                          className="group inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-[#F9FAFC] py-1.5 pl-2 pr-2.5 hover:border-[#427AB5]/30 hover:bg-[#EEF4FC]"
                        >
                          <UserRound size={12} className="text-[#406AAF]" />
                          <span className="body-font text-xs font-semibold text-zinc-700">
                            {child.firstName} {child.lastName}
                          </span>
                          <span className="body-font text-[10px] text-zinc-400">
                            {child.gradeName}
                            {child.sectionName ? ` ${child.sectionName}` : ""}
                          </span>
                          <ChevronRight
                            size={11}
                            className="text-zinc-300 group-hover:text-[#406AAF]"
                          />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 lg:justify-end">
                  <Link
                    href={`/parents/${parent.id}`}
                    className="body-font mr-1 inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#406AAF] hover:bg-[#EEF4FC]"
                  >
                    Profile <ChevronRight size={13} />
                  </Link>
                  {parent.phone ? (
                    <a
                      href={`tel:${parent.phone}`}
                      aria-label={`Call ${parent.firstName}`}
                      className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100 hover:text-[#406AAF]"
                    >
                      <Phone size={15} />
                    </a>
                  ) : null}
                  {parent.email ? (
                    <a
                      href={`mailto:${parent.email}`}
                      aria-label={`Email ${parent.firstName}`}
                      className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100 hover:text-[#406AAF]"
                    >
                      <Mail size={15} />
                    </a>
                  ) : null}
                  <Link
                    href="/messages"
                    aria-label={`Message ${parent.firstName}`}
                    className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100 hover:text-[#406AAF]"
                  >
                    <MessageSquareText size={15} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        {!loading && !error && totalPages > 1 ? (
          <nav
            aria-label="Parent directory pagination"
            className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 mt-1"
          >
            <p className="body-font text-xs text-zinc-400">
              Page {page} of {totalPages}
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page === 1}
                className="body-font inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 px-2.5 text-xs font-semibold text-zinc-500 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={13} /> Previous
              </button>
              {pageWindow(page, totalPages).map((pageNumber, index, pages) => (
                <span key={pageNumber} className="contents">
                  {index > 0 && pageNumber - pages[index - 1] > 1 ? (
                    <span className="body-font px-1 text-xs text-zinc-300">
                      …
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setPage(pageNumber)}
                    aria-current={pageNumber === page ? "page" : undefined}
                    className={`body-font h-8 min-w-8 rounded-lg px-2 text-xs font-semibold ${pageNumber === page
                        ? "bg-[#1A1020] text-white"
                        : "text-zinc-500 hover:bg-zinc-100"
                      }`}
                  >
                    {pageNumber}
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
                disabled={page === totalPages}
                className="body-font inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 px-2.5 text-xs font-semibold text-zinc-500 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next <ChevronRight size={13} />
              </button>
            </div>
          </nav>
        ) : null}
      </SketchCard>
    </div>
  );
}
