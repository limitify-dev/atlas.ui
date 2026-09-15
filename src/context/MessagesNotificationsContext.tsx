"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { io, Socket } from "socket.io-client";
import { MessageSquareText, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { hasModule } from "@/lib/modules";
import { getUnreadCount, type ChatMessage } from "@/lib/chat";

/**
 * A dedicated, lightweight socket connection — separate from InboxPanel's
 * own connection — so the unread badge and toast notifications stay live
 * on every portal page, not just while /messages is mounted. The server
 * auto-joins every connecting socket to all of the user's conversation
 * rooms (see ChatGateway.handleConnection), so no explicit room-joining is
 * needed here: connect once, listen, done.
 */

interface ToastItem {
  id: string;
  conversationId: string;
  senderName: string;
  senderAvatar: string | null;
  preview: string;
}

interface MessagesNotificationsValue {
  unreadCount: number;
}

const MessagesNotificationsContext = createContext<MessagesNotificationsValue>({
  unreadCount: 0,
});

export const useMessagesNotifications = () =>
  useContext(MessagesNotificationsContext);

function previewFor(msg: ChatMessage): string {
  if (msg.content?.trim()) {
    return msg.content.length > 90
      ? `${msg.content.slice(0, 90).trimEnd()}…`
      : msg.content;
  }
  switch (msg.type) {
    case "IMAGE":
      return "Sent a photo";
    case "FILE":
      return "Sent a file";
    case "AUDIO":
      return "Sent a voice note";
    case "VIDEO":
      return "Sent a video";
    default:
      return "Sent a new message";
  }
}

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");
}

export function MessagesNotificationsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const socketRef = useRef<Socket | null>(null);
  const meIdRef = useRef<string | null>(null);
  const unreadRefreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const refreshUnreadCount = useCallback(() => {
    getUnreadCount()
      .then(setUnreadCount)
      .catch(() => {});
  }, []);

  const scheduleUnreadRefresh = useCallback(() => {
    if (unreadRefreshTimerRef.current) {
      clearTimeout(unreadRefreshTimerRef.current);
    }
    unreadRefreshTimerRef.current = setTimeout(() => {
      unreadRefreshTimerRef.current = null;
      refreshUnreadCount();
    }, 150);
  }, [refreshUnreadCount]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Teachers have no inbox entry point in this portal (see TopBar) — don't
  // bother holding a socket open for a role that can never see the result.
  // Also skip entirely when the tenant doesn't have the Atlas Connect module
  // (the /chat endpoints 403 for them).
  const chatEnabled =
    !!user && user.role !== "TEACHER" && hasModule(user, "connect");

  useEffect(() => {
    if (!chatEnabled) return;

    let cancelled = false;

    fetch("/api/auth/token")
      .then((r) => r.json())
      .then(({ token }: { token?: string }) => {
        if (cancelled || !token) return;

        try {
          const payload = JSON.parse(atob(token.split(".")[1]));
          meIdRef.current = payload.sub ?? null;
        } catch {
          meIdRef.current = null;
        }

        refreshUnreadCount();

        const socketUrl =
          process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4000";
        const socket = io(`${socketUrl}/chat`, {
          transports: ["websocket", "polling"],
          auth: { token },
        });
        socketRef.current = socket;

        socket.on("new_message", (msg: ChatMessage) => {
          if (msg.senderId === meIdRef.current) return;
          // Update the header synchronously with the socket event. Reconcile
          // against the server shortly afterwards so read receipts or events
          // from another open tab cannot leave the count out of sync.
          setUnreadCount((count) => count + 1);
          scheduleUnreadRefresh();

          // Still show the toast on /messages itself — the inbox list
          // update doesn't tell you who just messaged you if you're
          // looking at a different conversation than the one that lit up.
          setToasts((prev) => [
            ...prev.filter((t) => t.conversationId !== msg.conversationId),
            {
              id: `${msg.id}`,
              conversationId: msg.conversationId,
              senderName: msg.sender?.name ?? "New message",
              senderAvatar: msg.sender?.avatar ?? null,
              preview: previewFor(msg),
            },
          ]);
        });

        socket.on("conversation_updated", scheduleUnreadRefresh);
        socket.on("messages_read", scheduleUnreadRefresh);
        socket.on("connect", refreshUnreadCount);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (unreadRefreshTimerRef.current) {
        clearTimeout(unreadRefreshTimerRef.current);
        unreadRefreshTimerRef.current = null;
      }
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [chatEnabled, refreshUnreadCount, scheduleUnreadRefresh]);

  // Auto-dismiss each toast ~6s after it appears.
  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((t) =>
      window.setTimeout(() => dismissToast(t.id), 6000),
    );
    return () => timers.forEach(window.clearTimeout);
  }, [toasts, dismissToast]);

  function openConversation(toast: ToastItem) {
    dismissToast(toast.id);
    router.push("/messages");
  }

  return (
    <MessagesNotificationsContext.Provider value={{ unreadCount }}>
      {children}

      {/* Toast stack — fixed top-right, visible on every portal page */}
      <div className="pointer-events-none fixed top-20 right-4 z-60 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)]">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="alert"
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-zinc-100 bg-white p-3 shadow-lg shadow-zinc-200/60 animate-in slide-in-from-top-2 fade-in duration-200"
          >
            <button
              onClick={() => openConversation(t)}
              className="flex min-w-0 flex-1 items-start gap-3 text-left"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#427AB5] text-white">
                {t.senderAvatar ? (
                  <img
                    src={t.senderAvatar}
                    alt={t.senderName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="body-font text-[11px] font-bold">
                    {initials(t.senderName)}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="body-font flex items-center gap-1.5 text-xs font-semibold text-[#1A1020]">
                  <MessageSquareText
                    size={11}
                    className="shrink-0 text-[#427AB5]"
                  />
                  <span className="truncate">{t.senderName}</span>
                </p>
                <p className="body-font mt-0.5 text-xs text-zinc-500 line-clamp-2">
                  {t.preview}
                </p>
              </div>
            </button>
            <button
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss"
              className="shrink-0 rounded-md p-1 text-zinc-300 hover:bg-zinc-50 hover:text-zinc-500 transition-colors"
            >
              <X size={13} />
            </button>
          </div>
        ))}
      </div>
    </MessagesNotificationsContext.Provider>
  );
}
