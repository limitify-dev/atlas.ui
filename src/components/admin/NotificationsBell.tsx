"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import {
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from "@/lib/notifications";

function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const mins = Math.round((Date.now() - then) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export default function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  function load() {
    setLoading(true);
    getMyNotifications(20)
      .then((res) => {
        setItems(res.notifications);
        setUnread(res.unreadCount);
      })
      .catch(() => {
        setItems([]);
        setUnread(0);
      })
      .finally(() => setLoading(false));
  }

  // Initial load + light polling for the unread badge
  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, []);

  // Close on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) load();
  }

  async function onItemClick(n: AppNotification) {
    if (n.isRead) return;
    setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
    setUnread((u) => Math.max(0, u - 1));
    try {
      await markNotificationRead(n.id);
    } catch {
      load();
    }
  }

  async function onMarkAll() {
    setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
    setUnread(0);
    try {
      await markAllNotificationsRead();
    } catch {
      load();
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={toggle}
        className="relative p-2 rounded-lg hover:bg-zinc-50 transition-colors"
        aria-label="Notifications"
      >
        <Bell size={17} className="text-zinc-500" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 min-w-3.5 h-3.5 px-0.5 bg-[#F7DD7D] text-[#1A1020] text-[8px] font-bold rounded-full flex items-center justify-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-zinc-100 bg-white shadow-lg shadow-zinc-100 z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-50">
            <p className="body-font text-sm font-semibold text-[#1A1020]">
              Notifications
              {unread > 0 && (
                <span className="ml-1.5 text-[11px] font-normal text-zinc-400">
                  {unread} unread
                </span>
              )}
            </p>
            {unread > 0 && (
              <button
                onClick={onMarkAll}
                className="inline-flex items-center gap-1 body-font text-[11px] font-semibold text-[#406AAF] hover:underline"
              >
                <CheckCheck size={12} /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading && items.length === 0 ? (
              <p className="body-font py-8 text-center text-xs text-zinc-400">Loading…</p>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <Bell size={20} className="mb-2 text-zinc-300" />
                <p className="body-font text-sm font-semibold text-zinc-500">All caught up</p>
                <p className="body-font mt-0.5 text-xs text-zinc-400">No notifications yet.</p>
              </div>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  onClick={() => onItemClick(n)}
                  className={`w-full text-left px-4 py-3 flex items-start gap-2.5 border-b border-zinc-50 transition-colors hover:bg-zinc-50 ${
                    n.isRead ? "" : "bg-[#F7FAFF]"
                  }`}
                >
                  <span
                    className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                      n.isRead ? "bg-transparent" : "bg-[#427AB5]"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="body-font text-xs font-semibold text-[#1A1020] truncate">
                      {n.title || "Notification"}
                    </p>
                    {n.message && (
                      <p className="body-font text-[11px] text-zinc-500 line-clamp-2">{n.message}</p>
                    )}
                    <p className="body-font text-[10px] text-zinc-400 mt-0.5">
                      {timeAgo(n.createdAt)}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
