"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  GraduationCap,
  BookOpen,
  Briefcase,
  School,
  DollarSign,
  MessageSquare,
  Settings,
  Crown,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ClipboardCheck,
  CreditCard,
  Layers,
  UsersRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Logo from "@/assets/common/atlas-icon.png";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { hasAnyModule, hasModule } from "@/lib/modules";
import type { GatedModule, Role, UserType } from "@/types/auth";

/* ─── Nav definition ─────────────────────────────────────────── */

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  premium?: boolean;
  /** Roles that can see this item. Empty = everyone. */
  roles?: Role[];
  /** UserTypes that can see this item. Empty = everyone. */
  userTypes?: UserType[];
  /** Platform module this item belongs to — hidden if the tenant lacks it. */
  moduleKey?: GatedModule;
  /** Hidden unless the tenant has at least one of these modules. */
  anyModule?: GatedModule[];
};

type NavGroup = { label?: string; items: NavItem[] };

const ALL_NAV_GROUPS: NavGroup[] = [
  {
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
        roles: ["SUPER_ADMIN", "ADMIN", "STAFF"],
      },
    ],
  },
  {
    label: "Users",
    items: [
      {
        label: "Students",
        href: "/students",
        icon: GraduationCap,
        roles: ["SUPER_ADMIN", "ADMIN", "STAFF"],
      },
      {
        label: "Teachers",
        href: "/teachers",
        icon: BookOpen,
        roles: ["SUPER_ADMIN", "ADMIN"],
        anyModule: ["academics", "finance", "attendance"],
      },
      {
        label: "Staff",
        href: "/staff",
        icon: Briefcase,
        roles: ["SUPER_ADMIN", "ADMIN"],
      },
      {
        label: "Parents",
        href: "/parents",
        icon: UsersRound,
        roles: ["SUPER_ADMIN", "ADMIN", "STAFF"],
        anyModule: ["academics", "finance"],
      },
    ],
  },
  {
    label: "School Setup",
    items: [
      {
        label: "Academic Years",
        href: "/setup/academic-years",
        icon: Layers,
        roles: ["SUPER_ADMIN", "ADMIN"],
      },
      {
        label: "Classrooms",
        href: "/setup/classrooms",
        icon: School,
        roles: ["SUPER_ADMIN", "ADMIN"],
      },
    ],
  },
  {
    label: "Modules",
    items: [
      {
        label: "Academics",
        href: "/academics",
        icon: School,
        roles: ["SUPER_ADMIN", "ADMIN"],
        moduleKey: "academics",
      },
      {
        label: "Attendance",
        href: "/attendance",
        icon: ClipboardCheck,
        roles: ["SUPER_ADMIN", "ADMIN"],
        moduleKey: "attendance",
      },
      {
        label: "Finance",
        href: "/finance",
        icon: DollarSign,
        roles: ["SUPER_ADMIN", "ADMIN"],
        moduleKey: "finance",
      },
      // {
      //   label: "Library",
      //   href: "/library",
      //   icon: LibraryBig,
      //   premium: true,
      //   roles: ["SUPER_ADMIN", "ADMIN", "STAFF"],
      // },
      // {
      //   label: "Logistics",
      //   href: "/logistics",
      //   icon: Truck,
      //   premium: true,
      //   roles: ["SUPER_ADMIN", "ADMIN"],
      // },
    ],
  },

  // ── Tools (gated by the Attendance module) ────────────────────
  {
    label: "Tools",
    items: [
      {
        label: "Card Management",
        href: "/tools/cards",
        icon: CreditCard,
        roles: ["SUPER_ADMIN", "ADMIN"],
        moduleKey: "attendance",
      },
    ],
  },

  // Teacher portal has its own minimal shell (no sidebar) — see TeacherShell.
  {
    items: [
      {
        label: "Atlas Connect",
        href: "/messages",
        icon: MessageSquare,
        moduleKey: "connect",
      },
    ],
  },
];

/* ─── Role filter ────────────────────────────────────────────── */

function canSee(
  item: NavItem,
  role?: Role,
  userType?: UserType,
  user?: { enabledModules?: GatedModule[] | null } | null,
): boolean {
  if (item.moduleKey && !hasModule(user, item.moduleKey)) return false;
  if (item.anyModule && !hasAnyModule(user, item.anyModule)) return false;
  if (!item.roles && !item.userTypes) return true;
  if (item.roles && role && item.roles.includes(role)) return true;
  if (item.userTypes && userType && item.userTypes.includes(userType))
    return true;
  return false;
}

function filterGroups(
  groups: NavGroup[],
  role?: Role,
  userType?: UserType,
  user?: { enabledModules?: GatedModule[] | null } | null,
): NavGroup[] {
  return groups
    .map((g) => ({
      ...g,
      items: g.items.filter((i) => canSee(i, role, userType, user)),
    }))
    .filter((g) => g.items.length > 0);
}

/* ─── NavLink ────────────────────────────────────────────────── */

function NavLink({
  href,
  icon: Icon,
  label,
  premium,
  active,
  collapsed,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  premium?: boolean;
  active: boolean;
  collapsed: boolean;
}) {
  return (
    <Link
      href={href}
      title={collapsed ? label : undefined}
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
              "body-font text-[13px] leading-none",
              active
                ? "font-semibold text-[#1A1020]"
                : "font-medium text-zinc-600",
            )}
          >
            {label}
          </span>
          {premium && (
            <span
              title="Premium feature"
              className="ml-auto inline-flex items-center rounded-full border border-[#E7D08A] bg-[#FFF6D8] p-1 text-[#7E5B00]"
            >
              <Crown size={11} />
            </span>
          )}
        </>
      )}
    </Link>
  );
}

/* ─── Sidebar ────────────────────────────────────────────────── */

interface AdminSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export default function AdminSidebar({
  collapsed,
  onToggle,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<string, boolean>
  >({});

  const toggleGroup = (key: string) =>
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }));

  const visibleGroups = filterGroups(
    ALL_NAV_GROUPS,
    user?.role,
    user?.userType,
    user,
  );

  const isActive = (href: string) =>
    href === "/dashboard" || href === "/teacher"
      ? pathname === href
      : pathname === href || pathname.startsWith(href + "/");

  return (
    <aside
      className={cn(
        "shrink-0 h-screen sticky top-0 bg-[#F8FAFD] border-r border-zinc-100 flex flex-col z-40 transition-all duration-300",
        collapsed ? "w-15" : "w-55",
      )}
    >
      {/* Collapse toggle */}
      <button
        onClick={onToggle}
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
          <span className="atlas-brand text-[19px] text-[#1A1020]">Atlas</span>
        )}
      </div>

      {/* Main nav */}
      <nav className="flex-1 overflow-y-auto py-3 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {collapsed ? (
          <div className="flex flex-col gap-0.5 px-1.5 py-1">
            {visibleGroups.map((group, gi) => (
              <div key={gi}>
                {gi > 0 && <div className="my-2 h-px bg-zinc-200/80 mx-1" />}
                <div className="flex flex-col gap-0.5">
                  {group.items.map(({ label, href, icon, premium }) => (
                    <NavLink
                      key={href}
                      href={href}
                      icon={icon}
                      label={label}
                      premium={premium}
                      active={isActive(href)}
                      collapsed={collapsed}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-4 px-3 py-1">
            {visibleGroups.map((group, gi) => {
              const groupKey = group.label ?? `group-${gi}`;
              const isGroupCollapsed =
                !!group.label && collapsedGroups[groupKey];
              return (
                <div key={gi}>
                  {group.label && (
                    <button
                      type="button"
                      onClick={() => toggleGroup(groupKey)}
                      className="mb-1.5 flex w-full items-center justify-between rounded-md px-2.5 py-1 text-left hover:bg-zinc-100/70"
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
                  )}
                  {!isGroupCollapsed && (
                    <div className="flex flex-col gap-0.5">
                      {group.items.map(({ label, href, icon, premium }) => (
                        <NavLink
                          key={href}
                          href={href}
                          icon={icon}
                          label={label}
                          premium={premium}
                          active={isActive(href)}
                          collapsed={collapsed}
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

      {/* Bottom — settings + logout */}
      <div
        className={cn(
          "shrink-0 border-t border-zinc-100 py-3 space-y-0.5",
          collapsed ? "px-1.5" : "px-3",
        )}
      >
        <NavLink
          href="/settings"
          icon={Settings}
          label="Settings"
          active={pathname === "/settings"}
          collapsed={collapsed}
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
  );
}
