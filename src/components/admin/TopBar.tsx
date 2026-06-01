"use client";

import { usePathname } from "next/navigation";
import { Search, Bell, Mail, ChevronDown, UserRound } from "lucide-react";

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
};

function getTitle(pathname: string): string {
  for (const [path, title] of Object.entries(titleMap)) {
    if (pathname === path || pathname.startsWith(path + "/")) return title;
  }
  return "Dashboard";
}

export default function AdminTopBar() {
  const pathname = usePathname();
  const title = getTitle(pathname);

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
        {/* Messages */}
        <button className="relative p-2 rounded-lg hover:bg-zinc-50 transition-colors">
          <Mail size={17} className="text-zinc-500" />
          <span className="absolute top-1 right-1 w-3.5 h-3.5 bg-[#427AB5] text-white text-[8px] font-bold rounded-full flex items-center justify-center">
            8
          </span>
        </button>

        {/* Notifications */}
        <button className="relative p-2 rounded-lg hover:bg-zinc-50 transition-colors">
          <Bell size={17} className="text-zinc-500" />
          <span className="absolute top-1 right-1 w-3.5 h-3.5 bg-[#F7DD7D] text-[#1A1020] text-[8px] font-bold rounded-full flex items-center justify-center">
            4
          </span>
        </button>

        <div className="w-px h-5 bg-zinc-100 mx-2" />

        {/* User */}
        <button className="flex items-center gap-2.5 hover:opacity-75 transition-opacity">
          <div className="h-8 w-8 shrink-0 rounded-full bg-[#427AB5] flex items-center justify-center">
            <UserRound size={14} className="text-white" />
          </div>
          <div className="text-left hidden sm:block">
            <p className="body-font text-[12.5px] font-semibold leading-tight text-[#1A1020]">
              User Profile
            </p>
            <p className="body-font text-[11px] leading-tight text-zinc-400">
              Placeholder
            </p>
          </div>
          <ChevronDown size={13} className="text-zinc-400" />
        </button>
      </div>
    </header>
  );
}
