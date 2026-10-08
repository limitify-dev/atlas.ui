"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  IdCard,
  UserCheck,
  MessageSquare,
  BarChart3,
  Settings,
  LogOut,
  Bell,
  Inbox,
} from "lucide-react";
import Logo from "@/assets/common/atlas-icon.png";
import { useAuth } from "@/context/AuthContext";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { cn } from "@/lib/utils";

const NAV = [
  { label: "Overview", href: "/studio", icon: LayoutDashboard, exact: true },
  { label: "Tenants", href: "/studio/tenants", icon: Building2 },
  { label: "Card Templates", href: "/studio/card-templates", icon: IdCard },
  { label: "Analytics", href: "/studio/analytics", icon: BarChart3 },
  { label: "Billing", href: "/studio/billing", icon: CreditCard },
  { label: "Onboarding", href: "/studio/onboarding-requests", icon: Inbox },
  { label: "Approvals", href: "/studio/approvals", icon: UserCheck },
  { label: "Feedback", href: "/studio/feedback", icon: MessageSquare },
  { label: "Settings", href: "/studio/settings", icon: Settings },
];

function NavItem({
  item,
  pathname,
  badge,
}: {
  item: (typeof NAV)[0];
  pathname: string;
  badge?: number;
}) {
  const active = item.exact
    ? pathname === item.href
    : pathname.startsWith(item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={cn(
        "group flex items-center gap-3 rounded-lg px-2.5 py-2 transition-all duration-150",
        active
          ? "bg-white/10 text-white"
          : "text-white/40 hover:bg-white/5 hover:text-white/70",
      )}
    >
      <Icon
        size={14}
        strokeWidth={active ? 2.2 : 1.8}
        className={
          active ? "text-white" : "text-white/40 group-hover:text-white/60"
        }
      />
      <span
        className={cn(
          "body-font text-[13px] leading-none",
          active ? "font-semibold" : "font-medium",
        )}
      >
        {item.label}
      </span>
      {badge && badge > 0 ? (
        <span className="ml-auto inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 body-font text-[10px] font-bold text-white">
          {badge > 99 ? "99+" : badge}
        </span>
      ) : active ? (
        <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#7BA7D4]" />
      ) : null}
    </Link>
  );
}

export default function StudioShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { logout, user } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const [pendingApprovals, setPendingApprovals] = useState(0);

  // Poll the pending admin-approval queue so the badge stays current.
  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .get<unknown[]>(
          "/studio/approvals",
          { status: "PENDING" },
          { skipClientCache: true },
        )
        .then((res) => {
          if (alive) setPendingApprovals(Array.isArray(res.data) ? res.data.length : 0);
        })
        .catch(() => {});
    load();
    const t = setInterval(load, 60_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [pathname]);

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8FAFC]">
      {/* Sidebar */}
      <aside className="w-52 shrink-0 flex flex-col h-screen bg-[#021224] border-r border-white/5">
        {/* Logo */}
        <div className="flex h-14 items-center gap-2.5 px-4 border-b border-white/5">
          <div
            className="flex items-center gap-2.5 rounded-sm"
            style={{ backgroundColor: "#ffffff" }}
          >
            <Image
              src={Logo}
              alt="Atlas"
              width={24}
              height={24}
              className="shrink-0 opacity-90"
            />
          </div>
          <div>
            <span className="atlas-brand text-[17px] text-white leading-none">
              Atlas
            </span>
            <div className="flex items-center gap-1 mt-0.5">
              <span className="body-font text-[9px] font-semibold uppercase tracking-[0.15em] text-white/30">
                Studio
              </span>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5 [scrollbar-width:none]">
          {NAV.map((item) => (
            <NavItem
              key={item.href}
              item={item}
              pathname={pathname}
              badge={
                item.href === "/studio/approvals" ? pendingApprovals : undefined
              }
            />
          ))}
        </nav>

        {/* User footer */}
        <div className="shrink-0 border-t border-white/5 p-2 space-y-0.5">
          {user && (
            <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-7 w-7 rounded-full object-cover shrink-0 border border-white/10"
                />
              ) : (
                <div className="h-7 w-7 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                  <span className="body-font text-[11px] font-bold text-white/70">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
              <div className="min-w-0">
                <p className="body-font text-xs font-medium text-white/70 truncate">
                  {user.name}
                </p>
                <p className="body-font text-[10px] text-white/30 truncate mt-0.5">
                  {user.email}
                </p>
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="group w-full flex items-center gap-3 rounded-lg px-2.5 py-2 text-white/30 hover:bg-white/5 hover:text-white/60 transition-all disabled:opacity-50"
          >
            <LogOut size={13} strokeWidth={1.8} />
            <span className="body-font text-[13px] font-medium leading-none">
              {loggingOut ? "Signing out…" : "Sign out"}
            </span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-14 shrink-0 bg-white border-b border-zinc-100 flex items-center justify-between px-6">
          <div className="body-font text-sm font-semibold text-zinc-700">
            {NAV.find((n) =>
              n.exact ? pathname === n.href : pathname.startsWith(n.href),
            )?.label ?? "Studio"}
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-50 hover:text-zinc-600" />
            <Link
              href="/studio/approvals"
              title={
                pendingApprovals > 0
                  ? `${pendingApprovals} admin account${pendingApprovals === 1 ? "" : "s"} awaiting approval`
                  : "No pending approvals"
              }
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-50 hover:text-zinc-600 transition-colors"
            >
              <Bell size={15} />
              {pendingApprovals > 0 && (
                <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 body-font text-[9px] font-bold text-white ring-2 ring-white">
                  {pendingApprovals > 9 ? "9+" : pendingApprovals}
                </span>
              )}
            </Link>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
