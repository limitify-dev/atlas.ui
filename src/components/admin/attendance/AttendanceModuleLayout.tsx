"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardList,
  UsersRound,
  BarChart3,
  Cpu,
  Settings2,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Logo from "@/assets/common/atlas-icon.png";
import AdminTopBar from "@/components/admin/TopBar";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  adminOnly?: boolean;
};

type NavGroup = { label?: string; items: NavItem[] };

const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { label: "Overview", href: "/attendance", icon: LayoutDashboard },
      { label: "Campus Entry", href: "/attendance/board", icon: ClipboardList },
    ],
  },
  {
    label: "People",
    items: [
      { label: "Students", href: "/attendance/students", icon: UsersRound },
    ],
  },
  {
    label: "Reports",
    items: [{ label: "Reports", href: "/attendance/report", icon: BarChart3 }],
  },
  {
    label: "Tools",
    items: [
      {
        label: "Devices",
        href: "/attendance/devices",
        icon: Cpu,
        adminOnly: true,
      },
      { label: "Settings", href: "/attendance/settings", icon: Settings2 },
    ],
  },
];

function isActive(pathname: string, href: string) {
  return href === "/attendance" ? pathname === href : pathname.startsWith(href);
}

function NavLink({
  item,
  collapsed,
  pathname,
}: {
  item: NavItem;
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
      )}
    </Link>
  );
}

export default function AttendanceModuleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { logout, user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const isAdmin = user?.role === "ADMIN";

  return (
    <div className="flex h-screen overflow-hidden">
      <aside
        className={cn(
          "shrink-0 h-screen sticky top-0 bg-[#F8FAFD] border-r border-zinc-100 flex flex-col z-40 transition-all duration-300",
          collapsed ? "w-15" : "w-56",
        )}
      >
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

        {!collapsed && (
          <div className="px-5 pb-2 space-y-2">
            <span className="body-font text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
              Attendance
            </span>
            {isAdmin && (
              <Link
                href="/dashboard"
                className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs font-medium text-zinc-500 hover:border-[#427AB5]/40 hover:bg-[#EEF4FB] hover:text-[#1A1020] transition-colors"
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
              className="flex items-center justify-center rounded-lg border border-zinc-200 bg-white p-2.5 text-zinc-500 hover:border-[#427AB5]/40 hover:bg-[#EEF4FB] hover:text-[#1A1020] transition-colors"
            >
              <ArrowLeft size={12} />
            </Link>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div
            className={cn(
              "flex flex-col",
              collapsed ? "gap-2 px-1.5 py-1" : "gap-4 px-3 py-1",
            )}
          >
            {NAV_GROUPS.map((group, gi) => {
              const items = group.items.filter((i) => !i.adminOnly || isAdmin);
              if (items.length === 0) return null;
              return (
                <div key={gi} className="flex flex-col gap-0.5">
                  {group.label && !collapsed && (
                    <span className="mb-1 px-2.5 body-font text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                      {group.label}
                    </span>
                  )}
                  {items.map((item) => (
                    <NavLink
                      key={item.href}
                      item={item}
                      collapsed={collapsed}
                      pathname={pathname}
                    />
                  ))}
                </div>
              );
            })}
          </div>
        </nav>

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

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <AdminTopBar />
        <main className="flex-1 overflow-y-auto p-5 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
