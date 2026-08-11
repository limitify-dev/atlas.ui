"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  CalendarCheck,
  CalendarClock,
  Shield,
  School2,
  Users,
  BookCopy,
  BookOpen,
  UserCheck,
  FileCheck2,
  BarChart3,
  Settings2,
  Crown,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Logo from "@/assets/common/atlas-icon.png";
import AdminTopBar from "@/components/admin/TopBar";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

/* ─── Nav definition ─────────────────────────────────────────── */

type AcademicsNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  premium?: boolean;
};

type AcademicsNavGroup = {
  label?: string;
  items: AcademicsNavItem[];
};

const ACADEMICS_NAV: AcademicsNavGroup[] = [
  {
    items: [{ label: "Overview", href: "/academics", icon: LayoutDashboard }],
  },
  {
    label: "Student Ops",
    items: [
      { label: "Students", href: "/academics/students", icon: Users },
      { label: "Classrooms", href: "/academics/classrooms", icon: School2 },
      {
        label: "Attendance",
        href: "/academics/attendance",
        icon: CalendarCheck,
      },
      { label: "Discipline", href: "/academics/discipline", icon: Shield },
      {
        label: "Report Cards",
        href: "/academics/report-cards",
        icon: FileText,
      },
      {
        label: "Consultations",
        href: "/academics/consultations",
        icon: CalendarClock,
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
        premium: true,
      },
      { label: "Academic Years", href: "/academics/timeline", icon: BookOpen },
    ],
  },
  {
    label: "Instruction",
    items: [
      {
        label: "Teachers",
        href: "/academics/teacher-assignments",
        icon: UserCheck,
      },
      {
        label: "Subjects",
        href: "/academics/subjects",
        icon: BookOpen,
      },
      {
        label: "Timetable",
        href: "/academics/timetable",
        icon: CalendarClock,
      },
      {
        label: "Assessments",
        href: "/academics/assessments",
        icon: FileCheck2,
      },
    ],
  },
  {
    items: [
      {
        label: "Reports",
        href: "/academics/reports",
        icon: BarChart3,
        premium: true,
      },
      {
        label: "School Settings",
        href: "/academics/settings",
        icon: Settings2,
      },
    ],
  },
];

function isActive(pathname: string, href: string) {
  return href === "/academics" ? pathname === href : pathname.startsWith(href);
}

/* ─── NavLink ────────────────────────────────────────────────── */

function NavLink({
  item,
  collapsed,
  pathname,
}: {
  item: AcademicsNavItem;
  collapsed: boolean;
  pathname: string;
}) {
  const active = isActive(pathname, item.href);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      className={cn(
        "group flex items-center rounded-lg border transition-all duration-150",
        collapsed ? "justify-center p-2.5" : "gap-3 px-2.5 py-2",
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
      {!collapsed && (
        <>
          <span
            className={cn(
              "body-font text-[13px] leading-none flex-1",
              active
                ? "font-semibold text-[#1A1020]"
                : "font-medium text-zinc-600",
            )}
          >
            {item.label}
          </span>
          {item.premium && (
            <span className="inline-flex items-center rounded-full border border-[#E7D08A] bg-[#FFF6D8] p-1 text-[#7E5B00]">
              <Crown size={11} />
            </span>
          )}
        </>
      )}
    </Link>
  );
}

/* ─── Shell ──────────────────────────────────────────────────── */

export default function AcademicsModuleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { logout, user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const isAdmin = user?.role === "ADMIN";
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<string, boolean>
  >({});

  const toggleGroup = (key: string) =>
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="flex h-screen overflow-hidden">
      {/* ── Sidebar ── */}
      <aside
        className={cn(
          "shrink-0 h-screen sticky top-0 bg-[#F8FAFD] border-r border-zinc-100 flex flex-col z-40 transition-all duration-300",
          collapsed ? "w-15" : "w-56",
        )}
      >
        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="absolute -right-3 top-5.5 z-50 flex h-6 w-6 items-center justify-center rounded-full border border-zinc-200 bg-[#F8FAFD] shadow-sm transition-colors hover:bg-zinc-50"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight size={11} className="text-zinc-500" />
          ) : (
            <ChevronLeft size={11} className="text-zinc-500" />
          )}
        </button>

        {/* Logo */}
        <div
          className={cn(
            "flex h-16 shrink-0 items-center overflow-hidden",
            collapsed ? "justify-center px-0" : "gap-2.5 px-5",
          )}
        >
          <Image
            src={Logo}
            alt="Atlas"
            width={28}
            height={28}
            className="shrink-0"
          />
          {!collapsed && (
            <span className="atlas-brand text-[19px] text-[#1A1020]">
              Atlas
            </span>
          )}
        </div>

        {/* Module label + back button */}
        {!collapsed && (
          <div className="px-5 pb-2 space-y-2">
            <span className="body-font text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
              Academics
            </span>
            {isAdmin && (
              <Link
                href="/dashboard"
                className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs font-medium text-zinc-500 hover:border-zinc-300 hover:text-[#1A1020] transition-colors"
              >
                <ArrowLeft size={12} />
                Back to Dashboard
              </Link>
            )}
          </div>
        )}
        {collapsed && isAdmin && (
          <div className="px-1.5 pb-2">
            <Link
              href="/dashboard"
              title="Back to Dashboard"
              className="flex items-center justify-center rounded-lg border border-zinc-200 bg-white p-2.5 text-zinc-500 hover:text-[#1A1020] transition-colors"
            >
              <ArrowLeft size={12} />
            </Link>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {collapsed ? (
            // Collapsed: icons only
            <div className="flex flex-col gap-0.5 px-1.5 py-1">
              {ACADEMICS_NAV.map((group, gi) => (
                <div key={gi}>
                  {gi > 0 && <div className="my-2 h-px bg-zinc-200/80 mx-1" />}
                  <div className="flex flex-col gap-0.5">
                    {group.items.map((item) => (
                      <NavLink
                        key={item.href}
                        item={item}
                        collapsed
                        pathname={pathname}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            // Expanded: group labels + collapsible sections
            <div className="flex flex-col gap-4 px-3 py-1">
              {ACADEMICS_NAV.map((group, gi) => {
                const groupKey = `group-${gi}`;
                const isGroupCollapsed = collapsedGroups[groupKey];
                return (
                  <div key={gi}>
                    {group.label ? (
                      <button
                        type="button"
                        onClick={() => toggleGroup(groupKey)}
                        className="mb-1.5 flex w-full items-center justify-between rounded-md px-2 py-1 text-left hover:bg-zinc-100/70"
                      >
                        <span className="body-font text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                          {group.label}
                        </span>
                        <ChevronDown
                          size={12}
                          className={cn(
                            "text-zinc-400 transition-transform",
                            isGroupCollapsed && "-rotate-90",
                          )}
                        />
                      </button>
                    ) : null}
                    {!isGroupCollapsed && (
                      <div className="flex flex-col gap-0.5">
                        {group.items.map((item) => (
                          <NavLink
                            key={item.href}
                            item={item}
                            collapsed={false}
                            pathname={pathname}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </nav>

        {/* Bottom */}
        <div
          className={cn(
            "shrink-0 border-t border-zinc-100 py-3 space-y-0.5",
            collapsed ? "px-1.5" : "px-3",
          )}
        >
          <button
            title={collapsed ? "Sign out" : undefined}
            onClick={logout}
            className={cn(
              "group w-full flex items-center rounded-lg border border-transparent transition-all duration-150 hover:border-red-200/70 hover:bg-red-50",
              collapsed ? "justify-center p-2.5" : "gap-3 px-2.5 py-2",
            )}
          >
            <span className="inline-flex shrink-0 rounded-md p-1.25 bg-zinc-100 text-zinc-500 group-hover:bg-red-100 group-hover:text-red-500">
              <LogOut size={13} strokeWidth={2} />
            </span>
            {!collapsed && (
              <span className="body-font text-[13px] leading-none font-medium text-zinc-600 group-hover:text-red-500">
                Sign out
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <AdminTopBar />
        <main className="flex-1 overflow-y-auto p-5 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
