"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  CalendarCheck,
  Shield,
  School2,
  Users,
  BookCopy,
  BookOpen,
  UserCheck,
  FileCheck2,
  BarChart3,
  CalendarCog,
  Settings2,
  Search,
  Crown,
  ChevronDown,
  ChevronRight,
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
  premium?: boolean;
};

type AcademicsNavGroup = {
  label?: string;
  items: AcademicsNavItem[];
};

const academicsNavGroups: AcademicsNavGroup[] = [
  {
    items: [
      {
        label: "Overview",
        href: "/academics",
        icon: LayoutDashboard,
        description: "KPIs, alerts, and term health overview",
      },
      {
        label: "Report Cards",
        href: "/academics/report-cards",
        icon: FileText,
        description: "Generate and track student report card PDFs",
      },
    ],
  },
  {
    label: "Student Ops",
    items: [
      {
        label: "Students",
        href: "/academics/students",
        icon: Users,
        description: "Student directory and profile operations",
      },
      {
        label: "Classrooms",
        href: "/academics/classrooms",
        icon: School2,
        description: "Class stream setup and mappings",
      },
      {
        label: "Attendance",
        href: "/academics/attendance",
        icon: CalendarCheck,
        description: "Daily attendance trends and class logs",
      },
      {
        label: "Discipline",
        href: "/academics/discipline",
        icon: Shield,
        description: "Behavior incidents, interventions, and follow-up",
      },
    ],
  },
  {
    label: "Planning",
    items: [
      {
        label: "Compliance",
        href: "/academics/curriculum",
        icon: BookCopy,
        description: "Term planning, M&E tracking, and interventions",
        premium: true,
      },
      {
        label: "Timeline",
        href: "/academics/timeline",
        icon: CalendarCog,
        description: "Term windows, milestones, and lock calendar board",
        premium: true,
      },
    ],
  },
  {
    label: "Instruction",
    items: [
      {
        label: "Teachers",
        href: "/academics/teacher-assignments",
        icon: UserCheck,
        description: "Workload, subject fit, and timetable assignments",
        premium: true,
      },
      {
        label: "Subjects",
        href: "/academics/subjects",
        icon: BookOpen,
        description: "Subject catalog and class-course structure",
        premium: true,
      },
      {
        label: "Assessments",
        href: "/academics/assessments",
        icon: FileCheck2,
        description: "Exams, rubrics, moderation, and grading",
        premium: true,
      },
    ],
  },

  {
    items: [
      {
        label: "Reports",
        href: "/academics/reports",
        icon: BarChart3,
        description: "Performance trends and mastery analytics",
        premium: true,
      },
      {
        label: "Settings",
        href: "/academics/settings",
        icon: Settings2,
        description: "Policies, lock rules, and notification controls",
      },
    ],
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
      {item.premium ? (
        <span
          title="Premium feature"
          className="ml-auto inline-flex items-center rounded-full border border-[#E7D08A] bg-[#FFF6D8] p-1 text-[#7E5B00]"
        >
          <Crown size={11} />
        </span>
      ) : null}
    </Link>
  );
}

export default function AcademicsModuleLayout({
  children,
}: AcademicsModuleLayoutProps) {
  const pathname = usePathname();
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<string, boolean>
  >({});

  const toggleGroup = (groupKey: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupKey]: !prev[groupKey],
    }));
  };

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

            <nav className="mt-0 flex gap-3 overflow-x-auto pb-1 lg:mt-4 lg:block lg:space-y-4 lg:pb-0 lg:pr-1">
              {academicsNavGroups.map((group, groupIndex) => (
                <div key={`${group.label ?? "group"}-${groupIndex}`}>
                  {group.label ? (
                    <button
                      type="button"
                      onClick={() => toggleGroup(`group-${groupIndex}`)}
                      className="mb-1.5 flex w-full items-center justify-between rounded-md px-2 py-1 text-left hover:bg-zinc-100/70"
                    >
                      <span className="body-font text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                        {group.label}
                      </span>
                      {collapsedGroups[`group-${groupIndex}`] ? (
                        <ChevronRight size={12} className="text-zinc-400" />
                      ) : (
                        <ChevronDown size={12} className="text-zinc-400" />
                      )}
                    </button>
                  ) : null}
                  {!group.label || !collapsedGroups[`group-${groupIndex}`] ? (
                    <div className="space-y-1">
                      {group.items.map((item) => (
                        <div key={item.href} className="min-w-32 lg:min-w-0">
                          <AcademicsNavLink item={item} pathname={pathname} />
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </nav>
          </aside>

          <section className="flex-1 min-w-0 p-4">{children}</section>
        </div>
      </div>
    </div>
  );
}
