"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookCopy,
  BookOpen,
  UserCheck,
  FileCheck2,
  BarChart3,
  CalendarCog,
  Settings2,
  Search,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface AcademicsModuleLayoutProps {
  children: React.ReactNode;
}

type AcademicsNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
};

const academicsNavItems: AcademicsNavItem[] = [
  {
    label: "Overview",
    href: "/academics",
    icon: LayoutDashboard,
    description: "KPIs, alerts, and term health overview",
  },
  {
    label: "Compliance Tracker",
    href: "/academics/curriculum",
    icon: BookCopy,
    description: "Term planning, M&E tracking, and interventions",
  },
  {
    label: "Subjects & Courses",
    href: "/academics/subjects",
    icon: BookOpen,
    description: "Subject catalog and class-course structure",
  },
  {
    label: "Teacher Assignments",
    href: "/academics/teacher-assignments",
    icon: UserCheck,
    description: "Workload, subject fit, and timetable assignments",
  },
  {
    label: "Assessments",
    href: "/academics/assessments",
    icon: FileCheck2,
    description: "Exams, rubrics, moderation, and grading",
  },
  {
    label: "Reports & Analytics",
    href: "/academics/reports",
    icon: BarChart3,
    description: "Performance trends and mastery analytics",
  },
  {
    label: "Academic Timeline",
    href: "/academics/timeline",
    icon: CalendarCog,
    description: "Term windows, milestones, and lock calendar board",
  },
  {
    label: "Settings",
    href: "/academics/settings",
    icon: Settings2,
    description: "Policies, lock rules, and notification controls",
  },
];

function isActive(pathname: string, href: string) {
  if (href === "/academics") return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}

function AcademicsNavLink({
  item,
  pathname,
}: {
  item: AcademicsNavItem;
  pathname: string;
}) {
  const active = isActive(pathname, item.href);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      className={cn(
        "group flex items-center gap-3 rounded-lg border transition-all duration-150",
        "px-2.5 py-2",
        active
          ? "border-[#427AB5]/20 bg-[#EEF4FB]"
          : "border-transparent hover:bg-white/70",
      )}
    >
      <span
        className={cn(
          "inline-flex shrink-0 rounded-md p-1.25",
          active
            ? "bg-[#427AB5] text-white"
            : "bg-zinc-100 text-zinc-500 group-hover:bg-zinc-200",
        )}
      >
        <Icon size={13} strokeWidth={2} />
      </span>

      <span
        className={cn(
          "block body-font text-[13px] leading-none",
          active ? "font-semibold text-[#1A1020]" : "font-medium text-zinc-600",
        )}
      >
        {item.label}
      </span>
    </Link>
  );
}

export default function AcademicsModuleLayout({
  children,
}: AcademicsModuleLayoutProps) {
  const pathname = usePathname();

  return (
    <div className="bg-[#ffffff]">
      <div className="mx-auto w-full max-w-400 bg-white shadow-[0_2px_10px_rgba(16,24,40,0.04)]">
        <div className="lg:flex lg:items-start">
          <aside className="border-b border-zinc-200/70 bg-[#F8FAFD] p-3 lg:sticky lg:top-0 lg:h-[calc(100vh-4rem)] lg:w-56 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r lg:p-2">
            <div className="hidden lg:block">
              <div className="relative mt-4">
                <Search
                  size={13}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  type="text"
                  placeholder="Search in academics"
                  className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-8 pr-3 text-xs text-zinc-600 outline-none transition-colors placeholder:text-zinc-400 focus:border-[#427AB5]"
                />
              </div>
            </div>

            <nav className="mt-0 flex gap-1.5 overflow-x-auto pb-1 lg:mt-4 lg:block lg:space-y-1 lg:pb-0 lg:pr-1">
              {academicsNavItems.map((item) => (
                <div key={item.href} className="min-w-32 lg:min-w-0">
                  <AcademicsNavLink item={item} pathname={pathname} />
                </div>
              ))}
            </nav>
          </aside>

          <section className="flex-1 min-w-0 p-4 sm:p-5 lg:p-6">
            {children}
          </section>
        </div>
      </div>
    </div>
  );
}
