"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import {
  clearAllNotifications,
  dismissNotification,
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from "@/lib/notifications";

// Auto-cleanup thresholds so notifications don't pile up in the dashboard.
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
// Read notifications are cleared a little while AFTER being read (not instantly),
// so a just-read item is still visible for a bit before it disappears.
const READ_GRACE_MS = 2 * 24 * 60 * 60 * 1000;

// A notification is auto-dismissed (deleted server-side) when it is older than
// 7 days, or it has been read for longer than the grace period.
function shouldAutoDismiss(n: AppNotification): boolean {
  const created = new Date(n.createdAt).getTime();
  if (Number.isNaN(created)) return false;
  if (Date.now() - created > SEVEN_DAYS_MS) return true;
  if (n.isRead) {
    const readRef = n.readAt ? new Date(n.readAt).getTime() : created;
    if (!Number.isNaN(readRef) && Date.now() - readRef > READ_GRACE_MS)
      return true;
  }
  return false;
}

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
    // Fetch a wider window so cleanup can chip away at any backlog, not just
    // the top 20 shown in the dropdown.
    getMyNotifications(100)
      .then(async (res) => {
        const stale = res.notifications.filter(shouldAutoDismiss);
        if (stale.length > 0) {
          // Delete them server-side so they don't come back on the next poll.
          await Promise.allSettled(stale.map((n) => dismissNotification(n.id)));
        }
        const remaining = res.notifications.filter(
          (n) => !shouldAutoDismiss(n),
        );
        const dismissedUnread = stale.filter((n) => !n.isRead).length;
        setItems(remaining.slice(0, 20));
        setUnread(Math.max(0, res.unreadCount - dismissedUnread));
      })
      .catch(() => {
        setItems([]);
        setUnread(0);
      })
      .finally(() => setLoading(false));
  }

  // Initial load + light polling for the unread badge. Also refresh as soon
  // as the tab becomes active again instead of waiting for the next interval.
  useEffect(() => {
    const initialLoad = window.setTimeout(load, 0);
    const t = setInterval(load, 15000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      clearTimeout(initialLoad);
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  // Close on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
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
    setItems((prev) =>
      prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)),
    );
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

  async function onClearAll() {
    setItems([]);
    setUnread(0);
    try {
      await clearAllNotifications();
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
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-50">
            <p className="body-font text-sm font-semibold text-[#1A1020]">
              Notifications
              {unread > 0 && (
                <span className="ml-1.5 text-[11px] font-normal text-zinc-400">
                  {unread} unread
                </span>
              )}
            </p>
            <div className="flex shrink-0 items-center gap-3">
              {unread > 0 && (
                <button
                  onClick={onMarkAll}
                  className="inline-flex items-center gap-1 body-font text-[11px] font-semibold text-[#406AAF] hover:underline"
                >
                  <CheckCheck size={12} /> Mark all read
                </button>
              )}
              {items.length > 0 && (
                <button
                  onClick={onClearAll}
                  className="inline-flex items-center gap-1 body-font text-[11px] font-semibold text-zinc-400 hover:text-rose-600 hover:underline"
                >
                  <Trash2 size={12} /> Clear all
                </button>
              )}
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading && items.length === 0 ? (
              <p className="body-font py-8 text-center text-xs text-zinc-400">
                Loading…
              </p>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <Bell size={20} className="mb-2 text-zinc-300" />
                <p className="body-font text-sm font-semibold text-zinc-500">
                  All caught up
                </p>
                <p className="body-font mt-0.5 text-xs text-zinc-400">
                  No notifications yet.
                </p>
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
                      <p className="body-font text-[11px] text-zinc-500 line-clamp-2">
                        {n.message}
                      </p>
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
