"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Wallet,
  BellRing,
  ClipboardCheck,
  Settings,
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

/* ─── Nav definition ─────────────────────────────────────────── */

type FinanceNavItem = { label: string; href: string; icon: LucideIcon };

const FINANCE_NAV: FinanceNavItem[] = [
  { label: "Overview", href: "/finance", icon: LayoutDashboard },
  { label: "Payments", href: "/finance/outstanding", icon: Wallet },
  { label: "Fee Reminders", href: "/finance/reminders", icon: BellRing },
  {
    label: "Follow-up Queue",
    href: "/finance/follow-up",
    icon: ClipboardCheck,
  },
];

function isActive(pathname: string, href: string) {
  return href === "/finance" ? pathname === href : pathname.startsWith(href);
}

/* ─── NavLink ────────────────────────────────────────────────── */

function NavLink({
  item,
  collapsed,
  pathname,
}: {
  item: FinanceNavItem;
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
            "body-font text-[13px] leading-none",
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

/* ─── Shell ──────────────────────────────────────────────────── */

export default function FinanceModuleLayout({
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
      {/* ── Sidebar ── */}
      <aside
        className={cn(
          "shrink-0 h-screen sticky top-0 bg-[#F8FAFD] border-r border-zinc-100 flex flex-col z-40 transition-all duration-300",
          collapsed ? "w-15" : "w-55",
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
              Finance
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

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-2 px-3 space-y-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {FINANCE_NAV.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              collapsed={collapsed}
              pathname={pathname}
            />
          ))}
        </nav>

        {/* Bottom */}
        <div
          className={cn(
            "shrink-0 border-t border-zinc-100 py-3 space-y-0.5",
            collapsed ? "px-1.5" : "px-3",
          )}
        >
          <NavLink
            item={{
              label: "Settings",
              href: "/finance/settings",
              icon: Settings,
            }}
            collapsed={collapsed}
            pathname={pathname}
          />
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
