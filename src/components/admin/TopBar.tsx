"use client";

import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, useEffect } from "react";
import {
  Search,
  Mail,
  ChevronDown,
  LogOut,
  User,
  Settings,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import type { Role } from "@/types/auth";
import NotificationsBell from "@/components/admin/NotificationsBell";

/* ─── Page title map ─────────────────────────────────────────── */

const titleMap: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/students": "Students",
  "/teachers": "Teachers",
  "/parents": "Parents",
  "/staff": "Staff",
  "/academics": "Academics",
  "/finance": "Finance",
  "/library": "Library",
  "/logistics": "Logistics",
  "/calendar": "Calendar",
  "/messages": "Atlas Connect",
  "/reports": "Reports",
  "/settings": "Settings",
  "/teacher/timetable": "My Timetable",
  "/teacher/assessments": "My Assessments",
  "/teacher/grading": "Grade Students",
  "/teacher": "Home",
};

function getTitle(pathname: string): string {
  for (const [path, title] of Object.entries(titleMap)) {
    if (pathname === path || pathname.startsWith(path + "/")) return title;
  }
  return "Dashboard";
}

/* ─── Role badge ─────────────────────────────────────────────── */

const ROLE_LABELS: Partial<Record<Role, string>> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  STAFF: "Staff",
  TEACHER: "Teacher",
};

function roleBadge(role: Role): string {
  return ROLE_LABELS[role] ?? role;
}

/* ─── Avatar initials ────────────────────────────────────────── */

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");
}

/* ─── Component ──────────────────────────────────────────────── */

export default function AdminTopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const title = getTitle(pathname);
  const isTeacher = user?.role === "TEACHER";

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const displayName = user?.name ?? "User";
  const displayRole = user?.role ? roleBadge(user.role) : "";
  const avatarUrl = user?.avatar ?? null;
  const userInitials = initials(displayName);

  return (
    <header className="h-16 shrink-0 bg-white border-b border-zinc-100 flex items-center gap-4 px-6 z-30">
      {/* Page title */}
      <h1 className="atlas-font text-[17px] font-black text-[#1A1020] tracking-tight w-36 shrink-0">
        {title}
      </h1>

      {/* Search */}
      <div className="flex-1 max-w-xs">
        <div className="relative">
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
          />
          <input
            type="text"
            placeholder="Search..."
            className="w-full pl-8 pr-4 py-1.75 text-[13px] bg-zinc-50 border border-zinc-200 rounded-lg outline-none focus:border-[#427AB5] focus:bg-white transition-all placeholder:text-zinc-400 body-font"
          />
        </div>
      </div>

      {/* Right actions */}
      <div className="ml-auto flex items-center gap-1">
        {/* Messages — hidden for teachers */}
        {!isTeacher && (
          <button
            onClick={() => router.push("/messages")}
            className="relative p-2 rounded-lg hover:bg-zinc-50 transition-colors"
            aria-label="Messages"
          >
            <Mail size={17} className="text-zinc-500" />
          </button>
        )}

        {/* Notifications */}
        <NotificationsBell />

        <div className="w-px h-5 bg-zinc-100 mx-2" />

        {/* User dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen((v) => !v)}
            className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
          >
            {/* Avatar */}
            <div className="h-8 w-8 shrink-0 rounded-full bg-[#427AB5] flex items-center justify-center overflow-hidden">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-white text-[11px] font-bold">
                  {userInitials}
                </span>
              )}
            </div>

            {/* Name + role */}
            <div className="text-left hidden sm:block">
              <p className="body-font text-[12.5px] font-semibold leading-tight text-[#1A1020]">
                {displayName}
              </p>
              <p className="body-font text-[11px] leading-tight text-zinc-400">
                {displayRole}
              </p>
            </div>
            <ChevronDown
              size={13}
              className={`text-zinc-400 transition-transform ${dropdownOpen ? "rotate-180" : ""}`}
            />
          </button>

          {/* Dropdown menu */}
          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-zinc-100 bg-white shadow-lg shadow-zinc-100 py-1 z-50">
              {/* User info header */}
              <div className="px-3.5 py-2.5 border-b border-zinc-50">
                <p className="body-font text-[12px] font-semibold text-[#1A1020] truncate">
                  {displayName}
                </p>
                <p className="body-font text-[11px] text-zinc-400 truncate">
                  {user?.email ?? ""}
                </p>
              </div>

              <button
                onClick={() => {
                  setDropdownOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left hover:bg-zinc-50 transition-colors"
              >
                <User size={13} className="text-zinc-400 shrink-0" />
                <span className="body-font text-[13px] text-zinc-600">
                  Profile
                </span>
              </button>

              <button
                onClick={() => {
                  setDropdownOpen(false);
                  router.push("/settings");
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left hover:bg-zinc-50 transition-colors"
              >
                <Settings size={13} className="text-zinc-400 shrink-0" />
                <span className="body-font text-[13px] text-zinc-600">
                  Settings
                </span>
              </button>

              <div className="my-1 h-px bg-zinc-50" />

              <button
                onClick={() => {
                  setDropdownOpen(false);
                  logout();
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left hover:bg-red-50 transition-colors group"
              >
                <LogOut
                  size={13}
                  className="text-zinc-400 group-hover:text-red-500 shrink-0"
                />
                <span className="body-font text-[13px] text-zinc-600 group-hover:text-red-500">
                  Sign out
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
