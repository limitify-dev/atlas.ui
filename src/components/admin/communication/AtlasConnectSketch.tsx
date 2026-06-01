"use client";

import { useState } from "react";
import {
  MessageSquare,
  Megaphone,
  Bell,
  LogOut,
  ChevronRight,
  User,
} from "lucide-react";
import Image from "next/image";
import atlasLogo from "@/assets/common/atlas-icon.png";
import { cn } from "@/lib/utils";

const navItems = [
  { id: "messages" as const, label: "Messages", icon: MessageSquare },
  { id: "announcements" as const, label: "Announcements", icon: Megaphone },
  { id: "notifications" as const, label: "Notifications", icon: Bell },
] as const;

type View = (typeof navItems)[number]["id"];

function Panel({ title }: { title: string }) {
  return (
    <div className="h-full flex flex-col p-6 sm:p-8">
      <div className="rounded-2xl border border-zinc-200/70 bg-white p-6 shadow-sm">
        <p className="text-[12px] font-medium uppercase tracking-[0.2em] text-slate-400">
          Atlas Connect
        </p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{title}</h2>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200/70 bg-white p-4">
          <p className="text-sm font-semibold text-slate-900">Recent activity</p>
          <p className="mt-2 text-sm text-zinc-600">Design ported from Atlas-Web UI shell.</p>
        </div>
        <div className="rounded-2xl border border-zinc-200/70 bg-white p-4">
          <p className="text-sm font-semibold text-slate-900">Pending actions</p>
          <p className="mt-2 text-sm text-zinc-600">Connect this panel to your data layer.</p>
        </div>
        <div className="rounded-2xl border border-zinc-200/70 bg-white p-4 md:col-span-2 xl:col-span-1">
          <p className="text-sm font-semibold text-slate-900">Status</p>
          <p className="mt-2 text-sm text-zinc-600">UI ready for integration.</p>
        </div>
      </div>
    </div>
  );
}

export default function AtlasConnectSketch() {
  const [view, setView] = useState<View>("messages");
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="flex overflow-hidden relative h-[calc(100vh-4rem)] bg-white">
      <div className="pointer-events-none absolute inset-0 z-0">
        <div className="absolute -top-24 right-8 h-56 w-56 rounded-full bg-primary/8 blur-3xl" />
        <div className="absolute -bottom-24 left-20 h-72 w-72 rounded-full bg-sky-400/8 blur-3xl" />
      </div>

      <div
        className={cn(
          "shrink-0 bg-linear-to-b from-slate-900 via-slate-900 to-slate-800 flex flex-col py-5 gap-1 border-r border-white/5 transition-all duration-300 ease-in-out relative group/sidebar",
          isExpanded ? "w-56" : "w-20 items-center",
        )}
      >
        <button
          className={cn(
            "absolute -right-3 top-6 z-50 h-6 w-6 rounded-full border border-border bg-background shadow-md opacity-0 group-hover/sidebar:opacity-100 transition-opacity flex items-center justify-center",
            isExpanded && "rotate-180",
          )}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <ChevronRight className="h-3 w-3" />
        </button>

        <div
          className={cn(
            "mb-3 flex items-center gap-3 overflow-hidden transition-all duration-300",
            isExpanded ? "px-5 justify-start" : "justify-center",
          )}
        >
          <div className="w-10 h-10 min-w-10 rounded-2xl bg-white border border-white/10 overflow-hidden flex items-center justify-center backdrop-blur-sm">
            <Image src={atlasLogo} alt="Atlas" className="h-7 w-7 object-contain" />
          </div>
          <span
            className={cn(
              "text-[12px] uppercase tracking-[0.2em] text-slate-400 font-medium whitespace-nowrap transition-all duration-300",
              isExpanded ? "opacity-100 w-auto" : "opacity-0 w-0 hidden",
            )}
          >
            Connect
          </span>
        </div>

        <div className={cn("h-px bg-white/10 mb-3", isExpanded ? "mx-5" : "w-8")} />

        <div className={cn("flex flex-col gap-1.5", isExpanded ? "px-3" : "items-center")}>
          {navItems.map((item) => {
            const isActive = view === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setView(item.id)}
                className={cn(
                  "w-full rounded-2xl flex items-center gap-3 transition-all duration-200 group relative",
                  isExpanded ? "px-3 py-2.5" : "w-11 h-11 justify-center",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                    : "text-slate-400 hover:bg-white/8 hover:text-white",
                )}
              >
                <item.icon className="w-5 h-5 min-w-5" />
                <span
                  className={cn(
                    "text-sm font-semibold tracking-tight whitespace-nowrap transition-all duration-300 overflow-hidden",
                    isExpanded ? "opacity-100 w-auto" : "w-0 opacity-0 hidden",
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className={cn("mt-auto flex flex-col gap-1.5", isExpanded ? "px-3" : "items-center")}>
          <div className={cn("h-px bg-white/10", isExpanded ? "" : "w-8")} />

          <button
            className={cn(
              "w-full rounded-2xl flex items-center gap-3 transition-all",
              isExpanded ? "px-3 py-2.5" : "w-11 h-11 justify-center",
              "text-rose-300 hover:bg-rose-500/15 hover:text-rose-100",
            )}
            title="Log out"
          >
            <LogOut className="w-5 h-5 min-w-5" />
            <span
              className={cn(
                "text-sm font-semibold whitespace-nowrap transition-all duration-300 overflow-hidden",
                isExpanded ? "opacity-100 w-auto" : "w-0 opacity-0 hidden",
              )}
            >
              Log out
            </span>
          </button>

          <div
            className={cn(
              "flex items-center gap-3 overflow-hidden transition-all duration-300 cursor-pointer rounded-2xl hover:bg-white/8",
              isExpanded ? "px-3 py-2.5" : "justify-center p-1.5",
            )}
          >
            <div className="w-9 h-9 min-w-9 rounded-2xl bg-slate-700 flex items-center justify-center overflow-hidden text-slate-200 shadow-lg ring-2 ring-white/10">
              <User className="w-4 h-4" />
            </div>
            <div className={cn("transition-all duration-300 min-w-0", isExpanded ? "opacity-100 w-auto" : "opacity-0 w-0 hidden")}>
              <p className="text-sm font-medium text-white truncate">User</p>
              <p className="text-[11px] text-slate-400 truncate">Member</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col bg-background relative overflow-hidden z-10">
        {view === "messages" && <Panel title="Messages" />}
        {view === "announcements" && <Panel title="Announcements" />}
        {view === "notifications" && <Panel title="Notifications" />}
      </div>
    </div>
  );
}
