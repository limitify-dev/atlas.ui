"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Megaphone,
  BarChart2,
  CalendarDays,
  Sparkles,
  Plus,
  Send,
  Heart,
  Eye,
  Search,
  Users,
  Clock,
  MapPin,
  X,
  ArrowLeft,
  Camera,
  MessageCircle,
  Check,
  Trash2,
  GraduationCap,
  Pencil,
  PenLine,
  Upload,
  ImagePlus,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import {
  createEvent,
  updateEvent,
  deleteEvent,
  getEvents,
  uploadEventThumbnail,
  type SchoolEvent,
} from "@/lib/events";
import {
  getMoments,
  uploadMomentImages,
  updateMoment,
  deleteMoment,
} from "@/lib/moments";
import { getClassrooms, type Classroom } from "@/lib/academics-config";
import { getUnreadCount } from "@/lib/chat";
import {
  createPoll,
  deletePoll,
  getPolls,
  type Poll as ApiPoll,
} from "@/lib/polls";
import { useAuth } from "@/context/AuthContext";
import InboxPanel from "./InboxPanel";
import RichTextEditor from "@/components/admin/common/RichTextEditor";
import {
  isRichTextEmpty,
  sanitizeAnnouncementHtml,
} from "@/lib/sanitizeAnnouncementHtml";

// ─── Types ───────────────────────────────────────────────────────────────────

type PostType = "announcement" | "poll" | "event" | "moment";
type NavSection =
  | "compose"
  | "inbox"
  | "announcements"
  | "moments"
  | "polls"
  | "events";

const EVENT_CATEGORIES = ["All", "Academic", "Sports", "Cultural", "Admin"];

type AnnouncementPost = {
  id: string;
  type: "announcement";
  title: string;
  body: string;
  audience: string;
  audienceRaw: string;
  publishedAt: string;
  expiresAt: string | null;
  status: string;
  stats: { seen: number };
};
type PollPost = {
  id: string;
  type: "poll";
  title: string;
  question: string;
  options: { label: string; votes: number }[];
  audience: string;
  deadline: string;
  publishedAt: string;
  stats: { seen: number; responses: number };
};
type Post = AnnouncementPost | PollPost;

// ─── API mappers ──────────────────────────────────────────────────────────────

function mapPollToPost(p: ApiPoll): PollPost {
  return {
    id: p.id,
    type: "poll",
    title: p.question,
    question: p.question,
    options: p.options.map((o) => ({ label: o.label, votes: o.votes })),
    audience: p.audience,
    deadline: p.expiresAt
      ? new Date(p.expiresAt).toLocaleDateString()
      : "No deadline",
    publishedAt: timeAgo(p.publishedAt),
    stats: { seen: 0, responses: p.totalVotes },
  };
}

function mapAnnouncementToPost(a: any): AnnouncementPost {
  return {
    id: a.id,
    type: "announcement",
    title: a.title,
    body: a.content ?? "",
    audienceRaw: a.audience ?? "ALL",
    audience:
      a.audience === "ALL"
        ? "Everyone"
        : a.audience === "PARENTS"
          ? "All Parents"
          : a.audience,
    publishedAt: (a.publishedAt ?? a.createdAt ?? "").slice(0, 10),
    expiresAt: a.expiresAt ? a.expiresAt.slice(0, 16) : null,
    status: a.status ?? "ACTIVE",
    stats: { seen: a.viewedCount ?? 0 },
  };
}

// ─── Config ───────────────────────────────────────────────────────────────────

const TYPE_CONFIG: Record<
  PostType,
  {
    label: string;
    Icon: React.ElementType;
    color: string;
    bg: string;
    border: string;
    barColor: string;
    gradient: string;
    blurb: string;
  }
> = {
  announcement: {
    label: "Announcement",
    Icon: Megaphone,
    color: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
    barColor: "bg-blue-500",
    gradient: "from-blue-400 to-indigo-600",
    blurb: "Broadcast a message to parents & staff",
  },
  poll: {
    label: "Poll",
    Icon: BarChart2,
    color: "text-violet-700",
    bg: "bg-violet-50",
    border: "border-violet-200",
    barColor: "bg-violet-500",
    gradient: "from-violet-400 to-purple-600",
    blurb: "Ask a question and collect votes",
  },
  event: {
    label: "Event",
    Icon: CalendarDays,
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    barColor: "bg-emerald-500",
    gradient: "from-emerald-400 to-teal-600",
    blurb: "Add a date to the school calendar",
  },
  moment: {
    label: "Moment",
    Icon: Sparkles,
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
    barColor: "bg-amber-500",
    gradient: "from-amber-400 to-orange-500",
    blurb: "Share photos from school life",
  },
};

const TYPE_SECTION: Record<PostType, NavSection> = {
  announcement: "announcements",
  poll: "polls",
  event: "events",
  moment: "moments",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  });
}

function fmtDate(d: string) {
  return new Date(`${d}T00:00:00`).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// ─── Shared card shell ──────────────────────────────────────────────────────
// One elevation language for every card in Connect: soft resting shadow,
// a slightly lifted hover state, and a hairline border that darkens on
// hover — this is what "feed of cards" vs "list of divs" hinges on.
const CARD_SHELL =
  "bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200";
const CARD_SHELL_INTERACTIVE = cn(
  CARD_SHELL,
  "hover:shadow-[0_16px_32px_-12px_rgba(15,23,42,0.14)] hover:border-zinc-300 hover:-translate-y-0.5",
);

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AtlasConnectSketch() {
  // Only admins may compose/manage broadcasts (announcements, polls, events,
  // moments). Non-admin staff get the Inbox (chat) only. The AuthProvider
  // hydrates `user` synchronously from the atlas_user cookie, so `isAdmin`
  // is stable on first render.
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  const [nav, setNav] = useState<NavSection>("inbox");
  const [composeType, setComposeType] = useState<PostType>("announcement");
  const [composeReturnTo, setComposeReturnTo] = useState<NavSection>("moments");
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [selectedMomentId, setSelectedMomentId] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [eventCat, setEventCat] = useState("All");

  // Moment edit
  const [editingMomentId, setEditingMomentId] = useState<string | null>(null);

  // Event edit
  const [editingEventId, setEditingEventId] = useState<string | null>(null);

  // Announcement edit
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);

  // API state
  const [posts, setPosts] = useState<Post[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementPost[]>([]);
  const [events, setEvents] = useState<SchoolEvent[]>([]);
  const [moments, setMoments] = useState<
    {
      id: string;
      title: string;
      class: string;
      teacher: string;
      caption: string;
      likes: number;
      time: string;
      photoUrls: string[];
    }[]
  >([]);
  const [loadingFeed, setLoadingFeed] = useState(true);

  // Inbox / chat auth state
  const [chatToken, setChatToken] = useState<string | null>(null);
  const [meId, setMeId] = useState<string>("");
  const [inboxUnread, setInboxUnread] = useState(0);

  const loadFeed = useCallback(async () => {
    try {
      const [eventsRes, momentsRes, announcementsRes, pollsRes] =
        await Promise.allSettled([
          getEvents(),
          getMoments(),
          api.get<any[]>("/announcements"),
          getPolls(),
        ]);

      if (eventsRes.status === "fulfilled") {
        setEvents(eventsRes.value);
      }

      const announcementPosts: AnnouncementPost[] =
        announcementsRes.status === "fulfilled"
          ? (announcementsRes.value.data ?? []).map(mapAnnouncementToPost)
          : [];

      // Expired announcements don't disappear on their own — delete them
      // server-side so the list doesn't keep piling up with stale posts.
      const now = Date.now();
      const expired = announcementPosts.filter(
        (a) => a.expiresAt && new Date(a.expiresAt).getTime() < now,
      );
      if (expired.length > 0) {
        await Promise.allSettled(
          expired.map((a) => api.delete(`/announcements/${a.id}`)),
        );
      }
      const expiredIds = new Set(expired.map((a) => a.id));
      setAnnouncements(announcementPosts.filter((a) => !expiredIds.has(a.id)));

      if (momentsRes.status === "fulfilled") {
        setMoments(
          momentsRes.value.map((m) => ({
            id: m.id,
            title: m.title,
            class: m.classLabel ?? "School",
            teacher: m.teacher.name,
            caption: m.caption ?? "",
            likes: m.likeCount,
            time: timeAgo(m.createdAt),
            photoUrls: m.photoUrls,
          })),
        );
      }

      // The polls section reads from `posts`.
      const pollPosts: Post[] =
        pollsRes.status === "fulfilled"
          ? pollsRes.value.map(mapPollToPost)
          : [];
      setPosts(pollPosts);
    } catch (e) {
      console.error("Failed to load feed:", e);
    } finally {
      setLoadingFeed(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  // Fetch the auth token (for WebSocket) and decode current user ID from JWT sub
  useEffect(() => {
    fetch("/api/auth/token")
      .then((r) => r.json())
      .then(({ token }) => {
        setChatToken(token ?? null);
        if (token) {
          try {
            const payload = JSON.parse(atob(token.split(".")[1]));
            if (payload.sub) setMeId(payload.sub);
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  // Inbox unread badge (polled every 30s when not on inbox tab)
  useEffect(() => {
    if (nav === "inbox") {
      setInboxUnread(0);
      return;
    }
    getUnreadCount()
      .then(setInboxUnread)
      .catch(() => {});
    const id = setInterval(() => {
      getUnreadCount()
        .then(setInboxUnread)
        .catch(() => {});
    }, 30_000);
    return () => clearInterval(id);
  }, [nav]);

  // Keep non-admins pinned to the Inbox — they have no compose/broadcast access.
  useEffect(() => {
    if (!isAdmin && nav !== "inbox") setNav("inbox");
  }, [isAdmin, nav]);

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-zinc-50 overflow-hidden">
      {/* ── Sidebar ── admin-only: non-admins only ever have Inbox, so a
          nav rail with a single item is pure clutter — skip it entirely
          and let Inbox fill the width instead. ──────────────────────── */}
      {isAdmin && (
        <aside className="w-52 shrink-0 bg-white border-r border-zinc-200 flex flex-col">
          <div className="p-3 relative">
            <button
              onClick={() => setNewMenuOpen((v) => !v)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#427AB5] text-white px-4 py-2.5 body-font text-xs font-semibold hover:bg-sky-600 transition-colors shadow-sm shadow-sky-900/10"
            >
              <Plus size={13} /> New Post
              <ChevronDown
                size={12}
                className={cn(
                  "transition-transform",
                  newMenuOpen && "rotate-180",
                )}
              />
            </button>
            {newMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setNewMenuOpen(false)}
                />
                <div className="absolute left-3 right-3 top-full mt-1.5 z-20 bg-white rounded-xl border border-zinc-200 shadow-lg overflow-hidden py-1">
                  {(
                    ["announcement", "poll", "event", "moment"] as PostType[]
                  ).map((type) => {
                    const cfg = TYPE_CONFIG[type];
                    const Icon = cfg.Icon;
                    return (
                      <button
                        key={type}
                        onClick={() => {
                          setComposeType(type);
                          setComposeReturnTo(TYPE_SECTION[type]);
                          setNav("compose");
                          setNewMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors text-left"
                      >
                        <span
                          className={cn(
                            "w-6 h-6 rounded-lg flex items-center justify-center shrink-0",
                            cfg.bg,
                          )}
                        >
                          <Icon size={12} className={cfg.color} />
                        </span>
                        {cfg.label}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <nav className="flex-1 px-2 space-y-0.5 py-1">
            {(
              [
                {
                  id: "inbox",
                  icon: MessageCircle,
                  label: "Inbox",
                  badge: inboxUnread,
                },
                { id: "announcements", icon: Megaphone, label: "Announcements" },
                { id: "moments", icon: Sparkles, label: "Moments" },
                { id: "polls", icon: BarChart2, label: "Polls" },
                { id: "events", icon: CalendarDays, label: "Events" },
              ] as {
                id: NavSection;
                icon: React.ElementType;
                label: string;
                badge?: number;
              }[]
            ).map(({ id, icon: Icon, label, badge }) => (
              <button
                key={id}
                onClick={() => setNav(id)}
                className={cn(
                  "w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl body-font text-sm font-medium transition-colors",
                  nav === id && id !== "compose"
                    ? "bg-[#427AB5] text-white"
                    : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800",
                )}
              >
                <Icon size={15} />
                <span className="flex-1 text-left text-xs">{label}</span>
                {badge ? (
                  <span className="text-[10px] font-bold bg-rose-500 text-white rounded-full px-1.5 py-0.5 leading-none">
                    {badge}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>

          <div className="p-3 border-t border-zinc-100">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full bg-[#427AB5] flex items-center justify-center shrink-0">
                <span className="text-white body-font text-[9px] font-bold">
                  {(user?.name ?? "?")
                    .split(" ")
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </span>
              </div>
              <div className="min-w-0">
                <p className="body-font text-xs font-semibold text-zinc-700 truncate">
                  {user?.name ?? "—"}
                </p>
                <p className="body-font text-[10px] text-zinc-400 truncate">
                  {user?.schoolName ?? ""}
                </p>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* ── Content ──────────────────────────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden">
        {/* COMPOSE — each post type gets its own dedicated composer (header,
            copy and form all tailored to that type), not a shared picker. */}
        {nav === "compose" &&
          (() => {
            const cfg = TYPE_CONFIG[composeType];
            const Icon = cfg.Icon;
            return (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div
                  className={cn(
                    "border-b px-6 py-4 flex items-center gap-3 shrink-0",
                    cfg.bg,
                    cfg.border,
                  )}
                >
                  <button
                    onClick={() => setNav(composeReturnTo)}
                    className="inline-flex items-center gap-1 body-font text-sm text-zinc-400 hover:text-zinc-700 transition-colors shrink-0"
                  >
                    <ArrowLeft size={14} />
                  </button>
                  <div
                    className={cn(
                      "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-white/70 border",
                      cfg.border,
                    )}
                  >
                    <Icon size={16} className={cfg.color} />
                  </div>
                  <div>
                    <p className="atlas-font text-base font-black text-[#1A1020]">
                      New {cfg.label}
                    </p>
                    <p className="body-font text-xs text-zinc-500 mt-0.5">
                      {cfg.blurb}
                    </p>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-5 max-w-2xl mx-auto w-full">
                  {composeType === "announcement" && (
                    <AnnouncementForm
                      onSuccess={() => {
                        loadFeed();
                        setNav("announcements");
                      }}
                    />
                  )}
                  {composeType === "poll" && (
                    <PollForm
                      options={pollOptions}
                      setOptions={setPollOptions}
                      onSuccess={() => {
                        loadFeed();
                        setNav("polls");
                      }}
                    />
                  )}
                  {composeType === "event" && (
                    <EventForm
                      onSuccess={() => {
                        loadFeed();
                        setNav("events");
                      }}
                    />
                  )}
                  {composeType === "moment" && (
                    <MomentForm
                      onSuccess={() => {
                        loadFeed();
                        setNav("moments");
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })()}

        {/* ANNOUNCEMENTS */}
        {nav === "announcements" &&
          (() => {
            return (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="bg-white border-b border-zinc-100 px-6 py-4 flex items-center justify-between shrink-0">
                  <div>
                    <p className="atlas-font text-base font-black text-[#1A1020]">
                      Announcements
                    </p>
                    <p className="body-font text-xs text-zinc-400 mt-0.5">
                      Broadcast messages to parents & staff
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setComposeType("announcement");
                      setComposeReturnTo("announcements");
                      setNav("compose");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors"
                  >
                    <Plus size={12} /> New
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto px-6 py-5">
                  {loadingFeed ? (
                    <div className="flex items-center justify-center py-16 text-zinc-400 body-font text-sm">
                      Loading…
                    </div>
                  ) : announcements.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-zinc-400 body-font text-sm gap-2">
                      <Megaphone size={24} className="text-zinc-300" />
                      No announcements yet. Create one to broadcast to your
                      school.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {announcements.map((ann) => (
                        <div key={ann.id}>
                          <div
                            className={cn(
                              CARD_SHELL_INTERACTIVE,
                              "p-4 flex gap-3",
                            )}
                          >
                            <div
                              className={cn(
                                "w-9 h-9 rounded-xl flex items-center justify-center shrink-0",
                                TYPE_CONFIG.announcement.bg,
                              )}
                            >
                              <Megaphone
                                size={16}
                                className={TYPE_CONFIG.announcement.color}
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-3 mb-1.5">
                                <p className="atlas-font font-black text-[#1A1020] text-sm leading-snug">
                                  {ann.title}
                                </p>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    onClick={() =>
                                      setEditingAnnId(
                                        editingAnnId === ann.id
                                          ? null
                                          : ann.id,
                                      )
                                    }
                                    className="p-1 rounded-lg hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 transition-colors"
                                    title="Edit announcement"
                                  >
                                    <Pencil size={12} />
                                  </button>
                                  <button
                                    onClick={async () => {
                                      if (
                                        !confirm(
                                          "Delete this announcement? This cannot be undone.",
                                        )
                                      )
                                        return;
                                      try {
                                        await api.delete(
                                          `/announcements/${ann.id}`,
                                        );
                                        setAnnouncements((prev) =>
                                          prev.filter((a) => a.id !== ann.id),
                                        );
                                        if (editingAnnId === ann.id) {
                                          setEditingAnnId(null);
                                        }
                                      } catch (e) {
                                        console.error(
                                          "Failed to delete announcement:",
                                          e,
                                        );
                                      }
                                    }}
                                    className="p-1 rounded-lg hover:bg-rose-50 text-zinc-400 hover:text-rose-600 transition-colors"
                                    title="Delete announcement"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 mb-2">
                                <span
                                  className={`body-font text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide border ${ann.status === "ACTIVE" ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-zinc-100 text-zinc-500 border-zinc-200"}`}
                                >
                                  {ann.status === "ACTIVE"
                                    ? ann.audience
                                    : "Draft"}
                                </span>
                                <span className="body-font text-[10px] text-zinc-400">
                                  {fmtDate(ann.publishedAt)}
                                </span>
                              </div>
                              <div
                                className="body-font text-xs text-zinc-500 leading-snug line-clamp-2 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:m-0 [&_a]:text-[#406AAF] [&_a]:underline"
                                dangerouslySetInnerHTML={{
                                  __html: sanitizeAnnouncementHtml(ann.body),
                                }}
                              />
                              {ann.expiresAt && (
                                <p className="body-font text-[10px] text-amber-600 mt-1.5 flex items-center gap-1">
                                  <Clock size={10} /> Expires{" "}
                                  {new Date(ann.expiresAt).toLocaleString(
                                    undefined,
                                    {
                                      month: "short",
                                      day: "numeric",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    },
                                  )}
                                </p>
                              )}
                              <div className="mt-2.5 pt-2.5 border-t border-zinc-100 flex items-center gap-3 body-font text-[11px] text-zinc-400">
                                <span className="flex items-center gap-1">
                                  <Eye size={11} /> {ann.stats.seen} seen
                                </span>
                              </div>
                            </div>
                          </div>
                          {editingAnnId === ann.id && (
                            <AnnouncementEditPanel
                              ann={ann}
                              onClose={() => setEditingAnnId(null)}
                              onSaved={(updated) => {
                                setAnnouncements((prev) =>
                                  prev.map((a) =>
                                    a.id === updated.id ? updated : a,
                                  ),
                                );
                                setEditingAnnId(null);
                              }}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

        {/* INBOX */}
        {nav === "inbox" && (
          <InboxPanel
            meId={meId}
            token={chatToken}
            meRole={user?.role}
            socketUrl={
              process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:6674"
            }
          />
        )}

        {/* MOMENTS */}
        {nav === "moments" &&
          (() => {
            const activeMoment = selectedMomentId
              ? moments.find((m) => m.id === selectedMomentId)
              : null;

            /* ── Detail view ── */
            if (activeMoment) {
              const isEditingThis = editingMomentId === activeMoment.id;
              return (
                <div className="flex-1 flex flex-col overflow-hidden">
                  {/* Detail header */}
                  <div className="bg-white border-b border-zinc-100 px-6 py-3.5 flex items-center justify-between shrink-0">
                    <button
                      onClick={() => {
                        setSelectedMomentId(null);
                        setEditingMomentId(null);
                      }}
                      className="inline-flex items-center gap-1.5 body-font text-sm font-semibold text-zinc-400 hover:text-[#1A1020] transition-colors"
                    >
                      <ArrowLeft size={15} /> Moments
                    </button>
                    <div className="flex items-center gap-2">
                      <span className="body-font text-[11px] font-semibold bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-full">
                        {activeMoment.class}
                      </span>
                      <span className="body-font text-xs text-zinc-400">
                        {activeMoment.teacher}
                      </span>
                      <button
                        onClick={() => {
                          setEditingMomentId(
                            isEditingThis ? null : activeMoment.id,
                          );
                        }}
                        className="inline-flex items-center gap-1 body-font text-xs font-semibold text-zinc-400 hover:text-[#427AB5] border border-zinc-200 hover:border-[#427AB5] px-2.5 py-1.5 rounded-lg transition-colors"
                      >
                        <PenLine size={12} />{" "}
                        {isEditingThis ? "Cancel" : "Edit"}
                      </button>
                      <button
                        onClick={async () => {
                          if (
                            !confirm(
                              "Delete this moment? This cannot be undone.",
                            )
                          )
                            return;
                          try {
                            await deleteMoment(activeMoment.id);
                            setSelectedMomentId(null);
                            await loadFeed();
                          } catch (e) {
                            console.error("Failed to delete moment:", e);
                          }
                        }}
                        className="inline-flex items-center gap-1 body-font text-xs font-semibold text-zinc-400 hover:text-rose-600 border border-zinc-200 hover:border-rose-300 px-2.5 py-1.5 rounded-lg transition-colors"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto">
                    {/* Inline edit form */}
                    {isEditingThis && (
                      <MomentEditPanel
                        momentId={activeMoment.id}
                        initialTitle={activeMoment.title}
                        initialCaption={activeMoment.caption}
                        onCancel={() => setEditingMomentId(null)}
                        onSaved={async () => {
                          setEditingMomentId(null);
                          await loadFeed();
                        }}
                      />
                    )}

                    {/* Cover */}
                    <div className="h-64 bg-zinc-100 relative shrink-0 overflow-hidden">
                      {activeMoment.photoUrls[0] ? (
                        <img
                          src={activeMoment.photoUrls[0]}
                          alt={activeMoment.title}
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Camera size={48} className="text-zinc-300" />
                        </div>
                      )}
                      <div className="absolute bottom-0 left-0 right-0 px-6 py-5 bg-linear-to-t from-black/70 to-transparent">
                        <p className="atlas-font text-2xl font-black text-white leading-tight">
                          {activeMoment.title}
                        </p>
                        <div className="flex items-center gap-3 mt-1.5">
                          <span className="body-font text-xs text-white/70 flex items-center gap-1">
                            <Heart size={11} /> {activeMoment.likes}
                          </span>
                          <span className="body-font text-xs text-white/70 flex items-center gap-1">
                            <Clock size={11} /> {activeMoment.time}
                          </span>
                          <span className="body-font text-xs text-white/70">
                            {activeMoment.photoUrls.length} photo
                            {activeMoment.photoUrls.length !== 1 ? "s" : ""}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Caption */}
                    {activeMoment.caption && (
                      <div className="px-6 py-5 bg-white border-b border-zinc-100">
                        <p className="body-font text-sm text-zinc-600 leading-relaxed">
                          {activeMoment.caption}
                        </p>
                      </div>
                    )}

                    {/* Photo grid */}
                    {activeMoment.photoUrls.length > 0 && (
                      <div className="px-6 py-5">
                        <p className="body-font text-[11px] font-bold text-zinc-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                          <Camera size={11} /> Photos ·{" "}
                          {activeMoment.photoUrls.length}
                        </p>
                        <div className="grid grid-cols-3 gap-2">
                          {activeMoment.photoUrls.map((url, i) => (
                            <a
                              key={i}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="aspect-square rounded-xl bg-zinc-100 relative overflow-hidden cursor-pointer hover:opacity-90 transition-opacity block"
                            >
                              <img
                                src={url}
                                alt={`Photo ${i + 1}`}
                                className="absolute inset-0 w-full h-full object-cover"
                              />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            /* ── Grid view ── */
            return (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="bg-white border-b border-zinc-100 px-6 py-4 flex items-center justify-between shrink-0">
                  <div>
                    <p className="atlas-font text-base font-black text-[#1A1020]">
                      Moments
                    </p>
                    <p className="body-font text-xs text-zinc-400 mt-0.5">
                      School life highlights shared by teachers
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setNav("compose");
                      setComposeType("moment");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors"
                  >
                    <Plus size={12} /> Add Moment
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto px-6 py-5">
                  <div className="grid grid-cols-4 gap-3">
                    {moments.length === 0 && (
                      <div className="col-span-4 flex flex-col items-center justify-center py-16 text-zinc-400 body-font text-sm gap-2">
                        <Camera size={24} className="text-zinc-300" />
                        No moments posted yet
                      </div>
                    )}
                    {moments.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setSelectedMomentId(m.id)}
                        className={cn(
                          CARD_SHELL_INTERACTIVE,
                          "overflow-hidden text-left group",
                        )}
                      >
                        <div className="h-28 bg-zinc-100 relative overflow-hidden">
                          {m.photoUrls[0] ? (
                            <img
                              src={m.photoUrls[0]}
                              alt={m.title}
                              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <Camera size={20} className="text-zinc-300" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                          <div className="absolute top-2 right-2">
                            <span className="body-font text-[9px] font-bold bg-black/40 backdrop-blur-sm text-white px-1.5 py-0.5 rounded-full">
                              {m.photoUrls.length} photo
                              {m.photoUrls.length !== 1 ? "s" : ""}
                            </span>
                          </div>
                          <div className="absolute top-2 left-2">
                            <span className="body-font text-[9px] font-bold bg-black/40 backdrop-blur-sm text-white px-1.5 py-0.5 rounded-full">
                              {m.class}
                            </span>
                          </div>
                          <div className="absolute bottom-0 left-0 right-0 px-2.5 py-2 bg-linear-to-t from-black/70 to-transparent">
                            <p className="atlas-font text-xs font-black text-white leading-tight">
                              {m.title}
                            </p>
                          </div>
                        </div>
                        <div className="p-2.5">
                          <p className="body-font text-[11px] text-zinc-500 leading-relaxed line-clamp-2">
                            {m.caption}
                          </p>
                          <div className="mt-2 flex items-center gap-2 text-[10px] text-zinc-400">
                            <span className="flex items-center gap-0.5">
                              <Heart size={10} /> {m.likes}
                            </span>
                            <span className="flex items-center gap-0.5">
                              <Clock size={10} /> {m.time}
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

        {/* POLLS */}
        {nav === "polls" &&
          (() => {
            const pollPosts = posts.filter(
              (p): p is PollPost => p.type === "poll",
            );
            const handleDeletePoll = async (id: string) => {
              if (!confirm("Delete this poll? This cannot be undone.")) return;
              try {
                await deletePoll(id);
                setPosts((prev) => prev.filter((p) => p.id !== id));
              } catch (e) {
                console.error("Failed to delete poll:", e);
              }
            };
            return (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="bg-white border-b border-zinc-100 px-6 py-4 flex items-center justify-between shrink-0">
                  <div>
                    <p className="atlas-font text-base font-black text-[#1A1020]">
                      Polls
                    </p>
                    <p className="body-font text-xs text-zinc-400 mt-0.5">
                      Community votes and surveys
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setComposeType("poll");
                      setComposeReturnTo("polls");
                      setNav("compose");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors"
                  >
                    <Plus size={12} /> New Poll
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto px-6 py-5">
                  {loadingFeed ? (
                    <div className="flex items-center justify-center py-16 text-zinc-400 body-font text-sm">
                      Loading…
                    </div>
                  ) : pollPosts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-zinc-400 body-font text-sm gap-2">
                      <BarChart2 size={24} className="text-zinc-300" />
                      No polls yet. Create one to gather feedback.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      {pollPosts.map((p: PollPost) => (
                        <PollCard
                          key={p.id}
                          post={p}
                          onDelete={handleDeletePoll}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

        {/* EVENTS */}
        {nav === "events" &&
          (() => {
            const filteredEvents =
              eventCat === "All"
                ? events
                : events.filter(
                    (e) =>
                      (e.category ?? "").toLowerCase() ===
                      eventCat.toLowerCase(),
                  );
            const selectedEvent = selectedEventId
              ? filteredEvents.find((e) => e.id === selectedEventId)
              : null;

            if (selectedEvent) {
              const isEditingThisEvent = editingEventId === selectedEvent.id;
              return (
                <div className="flex-1 flex flex-col overflow-hidden">
                  <div className="bg-white border-b border-zinc-100 px-6 py-3.5 flex items-center justify-between shrink-0">
                    <button
                      onClick={() => {
                        setSelectedEventId(null);
                        setEditingEventId(null);
                      }}
                      className="inline-flex items-center gap-1.5 body-font text-sm font-semibold text-zinc-400 hover:text-[#1A1020] transition-colors"
                    >
                      <ArrowLeft size={15} /> Events
                    </button>
                    <div className="flex items-center gap-2">
                      <span className="body-font text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
                        {selectedEvent.category ?? "Event"}
                      </span>
                      <button
                        onClick={() =>
                          setEditingEventId(
                            isEditingThisEvent ? null : selectedEvent.id,
                          )
                        }
                        className="inline-flex items-center gap-1 body-font text-xs font-semibold text-zinc-400 hover:text-[#427AB5] border border-zinc-200 hover:border-[#427AB5] px-2.5 py-1.5 rounded-lg transition-colors"
                      >
                        <PenLine size={12} />{" "}
                        {isEditingThisEvent ? "Cancel" : "Edit"}
                      </button>
                      <button
                        onClick={async () => {
                          if (
                            !confirm(
                              "Delete this event? This cannot be undone.",
                            )
                          )
                            return;
                          try {
                            await deleteEvent(selectedEvent.id);
                            setEvents((prev) =>
                              prev.filter((e) => e.id !== selectedEvent.id),
                            );
                            setSelectedEventId(null);
                            setEditingEventId(null);
                          } catch (e) {
                            console.error("Failed to delete event:", e);
                          }
                        }}
                        className="inline-flex items-center gap-1 body-font text-xs font-semibold text-zinc-400 hover:text-rose-600 border border-zinc-200 hover:border-rose-300 px-2.5 py-1.5 rounded-lg transition-colors"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto">
                    {isEditingThisEvent ? (
                      <div className="px-8 py-6 max-w-xl">
                        <EventEditPanel
                          event={selectedEvent}
                          onClose={() => setEditingEventId(null)}
                          onSaved={(updated) => {
                            setEvents((prev) =>
                              prev.map((e) =>
                                e.id === updated.id ? updated : e,
                              ),
                            );
                            setEditingEventId(null);
                          }}
                        />
                      </div>
                    ) : (
                      <>
                        <div className="h-64 relative overflow-hidden">
                          {selectedEvent.thumbnailUrl ? (
                            <img
                              src={selectedEvent.thumbnailUrl}
                              alt={selectedEvent.title}
                              className="absolute inset-0 w-full h-full object-cover"
                            />
                          ) : (
                            <div
                              className={`absolute inset-0 bg-linear-to-br ${TYPE_CONFIG.event.gradient} flex items-center justify-center`}
                            >
                              <CalendarDays
                                size={64}
                                className="text-white/25"
                              />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/20" />
                          <div className="absolute bottom-0 left-0 right-0 px-8 py-6 bg-linear-to-t from-black/70 to-transparent">
                            <p className="atlas-font text-2xl font-black text-white">
                              {selectedEvent.title}
                            </p>
                          </div>
                        </div>
                        <div className="px-8 py-6 space-y-4">
                          <div className="flex flex-wrap gap-3">
                            <span className="inline-flex items-center gap-1.5 body-font text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
                              <CalendarDays size={12} />{" "}
                              {fmtDate(selectedEvent.eventDate.slice(0, 10))}
                            </span>
                            {selectedEvent.time && (
                              <span className="inline-flex items-center gap-1.5 body-font text-xs font-semibold text-zinc-600 bg-zinc-100 px-3 py-1.5 rounded-full">
                                <Clock size={12} /> {selectedEvent.time}
                              </span>
                            )}
                            {selectedEvent.location && (
                              <span className="inline-flex items-center gap-1.5 body-font text-xs font-semibold text-zinc-600 bg-zinc-100 px-3 py-1.5 rounded-full">
                                <MapPin size={12} /> {selectedEvent.location}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1.5 body-font text-xs font-semibold text-zinc-600 bg-zinc-100 px-3 py-1.5 rounded-full">
                              <Users size={12} />{" "}
                              {selectedEvent.audience === "ALL"
                                ? "Everyone"
                                : selectedEvent.audience === "PARENTS"
                                  ? "All Parents"
                                  : selectedEvent.audience}
                            </span>
                          </div>
                          {selectedEvent.description && (
                            <p className="body-font text-sm text-zinc-600 leading-relaxed">
                              {selectedEvent.description}
                            </p>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="bg-white border-b border-zinc-100 px-6 py-4 flex items-center justify-between shrink-0">
                  <div>
                    <p className="atlas-font text-base font-black text-[#1A1020]">
                      Events
                    </p>
                    <p className="body-font text-xs text-zinc-400 mt-0.5">
                      School calendar and upcoming activities
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setComposeType("event");
                      setComposeReturnTo("events");
                      setNav("compose");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors"
                  >
                    <Plus size={12} /> New Event
                  </button>
                </div>

                {/* Category filter */}
                <div className="bg-white border-b border-zinc-100 px-6 py-2.5 flex items-center gap-2 shrink-0">
                  {EVENT_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setEventCat(cat)}
                      className={cn(
                        "body-font text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors",
                        eventCat === cat
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "border-zinc-200 text-zinc-500 hover:border-zinc-300 bg-white",
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto px-6 py-5">
                  {loadingFeed ? (
                    <div className="flex items-center justify-center py-16 text-zinc-400 body-font text-sm">
                      Loading…
                    </div>
                  ) : filteredEvents.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-zinc-400 body-font text-sm gap-2">
                      <CalendarDays size={24} className="text-zinc-300" />
                      {eventCat === "All"
                        ? "No events scheduled yet."
                        : `No ${eventCat} events found.`}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      {filteredEvents.map((event) => {
                        // Parse as LOCAL midnight off the date-only slice, not
                        // the raw UTC instant — otherwise getDate()/toLocaleString
                        // roll back a day for any viewer west of UTC.
                        const d = new Date(`${event.eventDate.slice(0, 10)}T00:00:00`);
                        return (
                          <button
                            key={event.id}
                            onClick={() => setSelectedEventId(event.id)}
                            className={cn(
                              CARD_SHELL_INTERACTIVE,
                              "overflow-hidden text-left group",
                            )}
                          >
                            {/* Cover — real thumbnail when uploaded, gradient fallback otherwise */}
                            <div className="h-36 relative overflow-hidden">
                              {event.thumbnailUrl ? (
                                <img
                                  src={event.thumbnailUrl}
                                  alt={event.title}
                                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              ) : (
                                <div
                                  className={`absolute inset-0 bg-linear-to-br ${TYPE_CONFIG.event.gradient} flex items-center justify-center`}
                                >
                                  <CalendarDays
                                    size={30}
                                    className="text-white/25"
                                  />
                                </div>
                              )}
                              <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/5 to-transparent" />

                              {/* Date badge */}
                              <div className="absolute top-2.5 left-2.5 bg-white/95 backdrop-blur-sm rounded-xl px-2.5 py-1.5 text-center min-w-11 shadow-sm">
                                <p className="atlas-font text-base font-black text-[#1A1020] leading-none">
                                  {d.getDate()}
                                </p>
                                <p className="body-font text-[9px] font-bold text-zinc-500 uppercase">
                                  {d.toLocaleString("en-US", {
                                    month: "short",
                                  })}
                                </p>
                              </div>

                              {event.category && (
                                <span className="absolute top-2.5 right-2.5 body-font text-[9px] font-bold bg-white/90 text-emerald-700 px-2 py-1 rounded-full uppercase tracking-wide">
                                  {event.category}
                                </span>
                              )}

                              <div className="absolute bottom-0 left-0 right-0 px-3.5 py-3">
                                <p className="atlas-font text-sm font-black text-white leading-tight line-clamp-2">
                                  {event.title}
                                </p>
                                {event.time && (
                                  <p className="body-font text-[10px] text-white/80 mt-0.5 flex items-center gap-1">
                                    <Clock size={9} /> {event.time}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="p-3.5 space-y-1.5">
                              {event.location && (
                                <p className="body-font text-[11px] text-zinc-500 flex items-center gap-1">
                                  <MapPin size={10} className="shrink-0" />{" "}
                                  {event.location}
                                </p>
                              )}
                              {event.description && (
                                <p className="body-font text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">
                                  {event.description}
                                </p>
                              )}
                              <div className="flex items-center gap-1 pt-1 body-font text-[10px] text-zinc-400">
                                <Users size={10} />
                                {event.audience === "ALL"
                                  ? "Everyone"
                                  : event.audience === "PARENTS"
                                    ? "All Parents"
                                    : event.audience}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
      </div>
    </div>
  );
}

// ─── Moment Edit Panel ────────────────────────────────────────────────────────

function MomentEditPanel({
  momentId,
  initialTitle,
  initialCaption,
  onCancel,
  onSaved,
}: {
  momentId: string;
  initialTitle: string;
  initialCaption: string;
  onCancel: () => void;
  onSaved: () => Promise<void>;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [caption, setCaption] = useState(initialCaption);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newUrls, setNewUrls] = useState<string[]>([]);
  const [error, setError] = useState("");

  const handleImageReplace = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError("");
    try {
      const uploaded = await uploadMomentImages(Array.from(files));
      setNewUrls(uploaded);
    } catch (e: any) {
      setError("Image upload failed. Try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    try {
      const dto: { title?: string; caption?: string; photoUrls?: string[] } = {
        title: title.trim(),
        caption: caption.trim(),
      };
      if (newUrls.length > 0) dto.photoUrls = newUrls;
      await updateMoment(momentId, dto);
      await onSaved();
    } catch (e: any) {
      setError(e?.message ?? "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-6 py-5 bg-amber-50 border-b border-amber-100 space-y-3">
      <p className="body-font text-xs font-bold text-amber-700 uppercase tracking-widest">
        Edit Moment
      </p>
      {error && (
        <p className="body-font text-xs text-rose-500 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
          {error}
        </p>
      )}
      <div>
        <label className="body-font text-xs font-semibold text-zinc-500 mb-1 block">
          Title
        </label>
        <input
          className="w-full border border-zinc-200 rounded-xl px-3 py-2 body-font text-sm text-zinc-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#427AB5]/30"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Moment title"
        />
      </div>
      <div>
        <label className="body-font text-xs font-semibold text-zinc-500 mb-1 block">
          Caption
        </label>
        <textarea
          rows={3}
          className="w-full border border-zinc-200 rounded-xl px-3 py-2 body-font text-sm text-zinc-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#427AB5]/30 resize-none"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Optional caption…"
        />
      </div>
      <div>
        <label className="body-font text-xs font-semibold text-zinc-500 mb-1 block">
          Replace Photos
        </label>
        <label
          className={cn(
            "inline-flex items-center gap-2 body-font text-xs font-semibold px-3 py-2 rounded-xl border border-dashed cursor-pointer transition-colors",
            uploading
              ? "border-zinc-200 text-zinc-300"
              : "border-zinc-300 text-zinc-500 hover:border-[#427AB5] hover:text-[#427AB5]",
          )}
        >
          <ImagePlus size={13} />
          {uploading
            ? "Uploading…"
            : newUrls.length > 0
              ? `${newUrls.length} photo${newUrls.length !== 1 ? "s" : ""} ready`
              : "Choose photos"}
          <input
            type="file"
            multiple
            accept="image/*"
            className="sr-only"
            disabled={uploading}
            onChange={(e) => handleImageReplace(e.target.files)}
          />
        </label>
        {newUrls.length > 0 && (
          <div className="flex gap-1.5 mt-2 flex-wrap">
            {newUrls.map((url, i) => (
              <div
                key={i}
                className="w-12 h-12 rounded-lg overflow-hidden bg-zinc-100 relative"
              >
                <img
                  src={url}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <button
          onClick={onCancel}
          className="body-font text-xs font-semibold px-4 py-2 rounded-xl border border-zinc-200 text-zinc-500 hover:bg-zinc-50 transition-colors"
        >
          Cancel
        </button>
        <button
          disabled={saving || uploading || !title.trim()}
          onClick={handleSave}
          className="body-font text-xs font-semibold px-4 py-2 rounded-xl bg-[#427AB5] text-white hover:bg-sky-600 disabled:opacity-50 transition-colors"
        >
          {saving ? "Saving…" : "Save Changes"}
        </button>
      </div>
    </div>
  );
}

// ─── Post Card ────────────────────────────────────────────────────────────────

function PollCard({
  post,
  onDelete,
}: {
  post: PollPost;
  onDelete?: (id: string) => void;
}) {
  const cfg = TYPE_CONFIG.poll;
  const Icon = cfg.Icon;
  const total = post.options.reduce((s, o) => s + o.votes, 0);
  const leadingVotes = Math.max(0, ...post.options.map((o) => o.votes));

  return (
    <div className={cn(CARD_SHELL_INTERACTIVE, "relative overflow-hidden")}>
      {onDelete && (
        <button
          onClick={() => onDelete(post.id)}
          title="Delete poll"
          className="absolute top-3.5 right-3.5 z-10 inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/90 border border-zinc-200 text-zinc-400 hover:text-rose-600 hover:border-rose-300 transition-colors"
        >
          <Trash2 size={12} />
        </button>
      )}
      <div className={cn("h-1 bg-linear-to-r", cfg.gradient)} />
      <div className="p-4">
        {/* Type badge + meta */}
        <div className="flex items-center justify-between mb-2.5">
          <span
            className={cn(
              "inline-flex items-center gap-1 body-font text-[10px] font-bold px-2 py-0.5 rounded-full border",
              cfg.color,
              cfg.bg,
              cfg.border,
            )}
          >
            <Icon size={9} /> {cfg.label.toUpperCase()}
          </span>
          <div className="flex items-center gap-2 body-font text-[11px] text-zinc-400">
            <span className="flex items-center gap-1">
              <Users size={10} /> {post.audience}
            </span>
            <span>{post.publishedAt}</span>
          </div>
        </div>

        {/* Title */}
        <p className="atlas-font font-black text-[#1A1020] text-base leading-snug">
          {post.title}
        </p>

        {/* Poll options */}
        <div className="mt-3 space-y-2">
          {post.options.map((opt) => {
            const pct = total ? Math.round((opt.votes / total) * 100) : 0;
            const leading = total > 0 && opt.votes === leadingVotes;
            return (
              <div key={opt.label}>
                <div className="flex justify-between body-font text-[11px] mb-1">
                  <span
                    className={cn(
                      "text-zinc-600",
                      leading && "font-semibold text-zinc-800",
                    )}
                  >
                    {opt.label}
                  </span>
                  <span
                    className={cn(
                      "font-bold",
                      leading ? "text-violet-700" : "text-zinc-400",
                    )}
                  >
                    {pct}%
                  </span>
                </div>
                <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      leading ? "bg-violet-500" : "bg-violet-300",
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
          <p className="body-font text-[10px] text-zinc-400 mt-1">
            Closes {post.deadline}
          </p>
        </div>

        {/* Stats row */}
        <div className="mt-3 pt-3 border-t border-zinc-100 flex items-center gap-4 body-font text-[11px] text-zinc-400">
          <span className="flex items-center gap-1">
            <BarChart2 size={11} /> {post.stats.responses} responded
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Compose Forms ────────────────────────────────────────────────────────────

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="body-font text-xs font-semibold text-zinc-500 mb-1.5 block">
        {label}
      </label>
      {children}
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300 focus:border-zinc-400";
const textareaCls = `${inputCls} resize-none`;

// ─── Event cover photo picker ── shared by EventForm & EventEditPanel ──────
function EventThumbnailField({
  previewUrl,
  onSelect,
  onClear,
}: {
  previewUrl: string;
  onSelect: (file: File) => void;
  onClear: () => void;
}) {
  const [isDragging, setIsDragging] = useState(false);

  function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (file && file.type.startsWith("image/")) onSelect(file);
  }

  return (
    <div>
      <label className="body-font text-xs font-semibold text-zinc-500 mb-1.5 block">
        Cover Photo{" "}
        <span className="text-zinc-300 font-normal">(optional)</span>
      </label>
      {previewUrl ? (
        <div className="relative rounded-2xl overflow-hidden h-40 bg-zinc-100 group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
          <button
            type="button"
            onClick={onClear}
            className="absolute top-2 right-2 h-7 w-7 flex items-center justify-center rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <X size={13} />
          </button>
          <label className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-lg bg-white/90 backdrop-blur-sm px-2.5 py-1.5 body-font text-[11px] font-semibold text-zinc-700 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
            <ImagePlus size={11} /> Replace
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => handleFiles(e.target.files)}
            />
          </label>
        </div>
      ) : (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={cn(
            "flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed cursor-pointer transition-colors py-8",
            isDragging
              ? "border-emerald-400 bg-emerald-50/50"
              : "border-zinc-200 bg-zinc-50/60 hover:border-zinc-300 hover:bg-zinc-50",
          )}
        >
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => handleFiles(e.target.files)}
          />
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white border border-zinc-200 shadow-sm">
            <ImagePlus size={20} className="text-zinc-400" />
          </div>
          <p className="body-font text-sm font-semibold text-zinc-600">
            Drop a cover photo or click to browse
          </p>
          <p className="body-font text-xs text-zinc-400">
            Shown on the event card & calendar page
          </p>
        </label>
      )}
    </div>
  );
}

function AnnouncementEditPanel({
  ann,
  onClose,
  onSaved,
}: {
  ann: AnnouncementPost;
  onClose: () => void;
  onSaved: (updated: AnnouncementPost) => void;
}) {
  const [title, setTitle] = useState(ann.title);
  const [content, setContent] = useState(ann.body);
  const [audience, setAudience] = useState(ann.audienceRaw);
  const [status, setStatus] = useState(ann.status);
  const [expiresAt, setExpiresAt] = useState(ann.expiresAt ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    if (!title.trim() || isRichTextEmpty(content)) {
      setError("Title and message are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await api.patch(`/announcements/${ann.id}`, {
        title,
        content,
        audience,
        status,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      });
      onSaved(mapAnnouncementToPost(res.data ?? res));
    } catch (e: any) {
      setError(e?.message ?? "Failed to update announcement.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-1 bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-3">
      {error && (
        <p className="body-font text-xs text-rose-500 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
          {error}
        </p>
      )}
      <FormField label="Title">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={inputCls}
        />
      </FormField>
      <FormField label="Message">
        <RichTextEditor value={content} onChange={setContent} minHeight={100} />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Audience">
          <select
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            className={inputCls}
          >
            <option value="ALL">Everyone</option>
            <option value="PARENTS">All Parents</option>
            <option value="STAFF">Staff</option>
            <option value="TEACHERS">Teachers</option>
          </select>
        </FormField>
        <FormField label="Status">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={inputCls}
          >
            <option value="ACTIVE">Active</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </FormField>
      </div>
      <FormField label="Expires at (optional)">
        <input
          type="datetime-local"
          value={expiresAt}
          onChange={(e) => setExpiresAt(e.target.value)}
          className={inputCls}
        />
      </FormField>
      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          onClick={onClose}
          className="body-font text-sm text-zinc-400 px-4 py-2 hover:text-zinc-600 transition-colors"
        >
          Cancel
        </button>
        <button
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1A1020] text-white px-5 py-2.5 body-font text-sm font-semibold hover:bg-zinc-800 transition-colors disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}

function EventEditPanel({
  event,
  onClose,
  onSaved,
}: {
  event: SchoolEvent;
  onClose: () => void;
  onSaved: (updated: SchoolEvent) => void;
}) {
  const [title, setTitle] = useState(event.title);
  const [date, setDate] = useState(event.eventDate.slice(0, 10));
  const [time, setTime] = useState(event.time ?? "");
  const [location, setLocation] = useState(event.location ?? "");
  const [category, setCategory] = useState(event.category ?? "Academic");
  const [audience, setAudience] = useState(event.audience ?? "ALL");
  const [description, setDescription] = useState(event.description ?? "");
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(
    event.thumbnailUrl ?? "",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    if (!title.trim() || !date) {
      setError("Title and date are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      let thumbnailUrl: string | undefined;
      if (thumbnailFile) {
        thumbnailUrl = await uploadEventThumbnail(thumbnailFile);
      } else if (!thumbnailPreview && event.thumbnailUrl) {
        thumbnailUrl = ""; // explicitly cleared
      }
      const updated = await updateEvent(event.id, {
        title,
        eventDate: new Date(date).toISOString(),
        time: time || undefined,
        location: location || undefined,
        category,
        audience,
        description: description || undefined,
        ...(thumbnailUrl !== undefined ? { thumbnailUrl } : {}),
      });
      onSaved(updated);
    } catch (e: any) {
      setError(e?.message ?? "Failed to update event.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-3">
      {error && (
        <p className="body-font text-xs text-rose-500 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
          {error}
        </p>
      )}
      <EventThumbnailField
        previewUrl={thumbnailPreview}
        onSelect={(file) => {
          setThumbnailFile(file);
          setThumbnailPreview(URL.createObjectURL(file));
        }}
        onClear={() => {
          setThumbnailFile(null);
          setThumbnailPreview("");
        }}
      />
      <FormField label="Event Title">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={inputCls}
        />
      </FormField>
      <div className="grid grid-cols-3 gap-3">
        <FormField label="Date">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={inputCls}
          />
        </FormField>
        <FormField label="Time">
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className={inputCls}
          />
        </FormField>
        <FormField label="Category">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={inputCls}
          >
            <option>Academic</option>
            <option>Sports</option>
            <option>Cultural</option>
            <option>Admin</option>
          </select>
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Location">
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className={inputCls}
          />
        </FormField>
        <FormField label="Target Audience">
          <select
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            className={inputCls}
          >
            <option value="ALL">Everyone</option>
            <option value="PARENTS">All Parents</option>
            <option value="STAFF">Staff</option>
            <option value="TEACHERS">Teachers</option>
          </select>
        </FormField>
      </div>
      <FormField label="Details">
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          className={textareaCls}
        />
      </FormField>
      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          onClick={onClose}
          className="body-font text-sm text-zinc-400 px-4 py-2 hover:text-zinc-600 transition-colors"
        >
          Cancel
        </button>
        <button
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1A1020] text-white px-5 py-2.5 body-font text-sm font-semibold hover:bg-zinc-800 transition-colors disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}

function AnnouncementForm({ onSuccess }: { onSuccess?: () => void }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [audience, setAudience] = useState("ALL");
  const [expiresAt, setExpiresAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handlePublish = async (status: "DRAFT" | "ACTIVE") => {
    if (!title.trim() || isRichTextEmpty(content)) {
      setError("Title and message are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api.post("/announcements", {
        title,
        content,
        audience,
        status,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : undefined,
      });
      if (status === "ACTIVE") onSuccess?.();
    } catch (e: any) {
      setError(e?.message ?? "Failed to create announcement.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <p className="body-font text-xs text-rose-500 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
          {error}
        </p>
      )}
      <FormField label="Title">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Term 3 Fee Payment Reminder"
          className={inputCls}
        />
      </FormField>
      <FormField label="Message">
        <RichTextEditor
          value={content}
          onChange={setContent}
          placeholder="Write your announcement…"
        />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Audience">
          <select
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            className={inputCls}
          >
            <option value="ALL">Everyone</option>
            <option value="PARENTS">All Parents</option>
            <option value="STAFF">Staff</option>
            <option value="TEACHERS">Teachers</option>
          </select>
        </FormField>
        <FormField label="Expires at (optional)">
          <input
            type="datetime-local"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            className={inputCls}
          />
        </FormField>
      </div>
      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          disabled={saving}
          onClick={() => handlePublish("DRAFT")}
          className="body-font text-sm text-zinc-400 px-4 py-2 hover:text-zinc-600 transition-colors disabled:opacity-50"
        >
          Save draft
        </button>
        <button
          disabled={saving}
          onClick={() => handlePublish("ACTIVE")}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1A1020] text-white px-5 py-2.5 body-font text-sm font-semibold hover:bg-zinc-800 transition-colors disabled:opacity-50"
        >
          <Send size={13} /> {saving ? "Publishing…" : "Publish"}
        </button>
      </div>
    </div>
  );
}

function PollForm({
  options,
  setOptions,
  onSuccess,
}: {
  options: string[];
  setOptions: (o: string[]) => void;
  onSuccess?: () => void;
}) {
  const [question, setQuestion] = useState("");
  const [audience, setAudience] = useState("ALL");
  const [deadline, setDeadline] = useState("");
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const publish = async (status: "DRAFT" | "ACTIVE") => {
    const opts = options.map((o) => o.trim()).filter(Boolean);
    if (!question.trim()) {
      setError("A question is required.");
      return;
    }
    if (opts.length < 2) {
      setError("Add at least two options.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await createPoll({
        question: question.trim(),
        options: opts,
        audience,
        allowMultiple,
        expiresAt: deadline ? new Date(deadline).toISOString() : undefined,
        status,
      });
      if (status === "ACTIVE") onSuccess?.();
    } catch (e: unknown) {
      setError((e as { message?: string })?.message ?? "Failed to create poll.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <p className="body-font text-xs text-rose-500 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
          {error}
        </p>
      )}
      <FormField label="Question">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. What time works best for you?"
          className={inputCls}
        />
      </FormField>
      <FormField label="Options">
        <div className="space-y-2">
          {options.map((opt, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={opt}
                onChange={(e) => {
                  const next = [...options];
                  next[i] = e.target.value;
                  setOptions(next);
                }}
                placeholder={`Option ${i + 1}`}
                className={inputCls}
              />
              {options.length > 2 && (
                <button
                  onClick={() => setOptions(options.filter((_, j) => j !== i))}
                  className="text-zinc-300 hover:text-rose-500 transition-colors shrink-0"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          ))}
          {options.length < 6 && (
            <button
              onClick={() => setOptions([...options, ""])}
              className="body-font text-xs text-zinc-400 hover:text-zinc-700 inline-flex items-center gap-1 transition-colors"
            >
              <Plus size={12} /> Add option
            </button>
          )}
        </div>
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Deadline (optional)">
          <input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className={inputCls}
          />
        </FormField>
        <FormField label="Audience">
          <select
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            className={inputCls}
          >
            <option value="ALL">Everyone</option>
            <option value="PARENTS">All Parents</option>
            <option value="STAFF">Staff</option>
            <option value="TEACHERS">Teachers</option>
          </select>
        </FormField>
      </div>
      <label className="flex items-center gap-2 body-font text-xs text-zinc-600">
        <input
          type="checkbox"
          checked={allowMultiple}
          onChange={(e) => setAllowMultiple(e.target.checked)}
        />
        Allow selecting multiple options
      </label>
      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          disabled={saving}
          onClick={() => publish("DRAFT")}
          className="body-font text-sm text-zinc-400 px-4 py-2 hover:text-zinc-600 transition-colors disabled:opacity-50"
        >
          Save draft
        </button>
        <button
          disabled={saving}
          onClick={() => publish("ACTIVE")}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1A1020] text-white px-5 py-2.5 body-font text-sm font-semibold hover:bg-zinc-800 transition-colors disabled:opacity-50"
        >
          <Send size={13} /> {saving ? "Publishing…" : "Publish Poll"}
        </button>
      </div>
    </div>
  );
}

function EventForm({ onSuccess }: { onSuccess?: () => void }) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Academic");
  const [audience, setAudience] = useState("ALL");
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Classroom picker state
  const [classroomSearch, setClassroomSearch] = useState("");
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [selectedClassroomIds, setSelectedClassroomIds] = useState<string[]>(
    [],
  );
  const [classroomPickerOpen, setClassroomPickerOpen] = useState(false);
  const [loadingClassrooms, setLoadingClassrooms] = useState(false);

  useEffect(() => {
    setLoadingClassrooms(true);
    getClassrooms()
      .then((res) => setClassrooms(res.items ?? []))
      .catch(() => {})
      .finally(() => setLoadingClassrooms(false));
  }, []);

  const filteredClassrooms = classrooms.filter((c) =>
    `${c.name} ${c.gradeName} ${c.sectionName ?? ""}`
      .toLowerCase()
      .includes(classroomSearch.toLowerCase()),
  );

  const selectedClassrooms = classrooms.filter((c) =>
    selectedClassroomIds.includes(c.id),
  );

  const toggleClassroom = (id: string) => {
    setSelectedClassroomIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handlePublish = async () => {
    if (!title.trim() || !date) {
      setError("Title and date are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      // Build gradeTarget label from selected classrooms
      const gradeTarget =
        selectedClassrooms.length > 0
          ? selectedClassrooms.map((c) => c.name).join(", ")
          : undefined;

      let thumbnailUrl: string | undefined;
      if (thumbnailFile) {
        thumbnailUrl = await uploadEventThumbnail(thumbnailFile);
      }

      await createEvent({
        title,
        eventDate: new Date(date).toISOString(),
        time: time || undefined,
        location: location || undefined,
        description: description || undefined,
        category,
        gradeTarget,
        audience,
        thumbnailUrl,
      });
      onSuccess?.();
    } catch (e: any) {
      setError(e?.message ?? "Failed to create event.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <p className="body-font text-xs text-rose-500 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
          {error}
        </p>
      )}
      <EventThumbnailField
        previewUrl={thumbnailPreview}
        onSelect={(file) => {
          setThumbnailFile(file);
          setThumbnailPreview(URL.createObjectURL(file));
        }}
        onClear={() => {
          setThumbnailFile(null);
          setThumbnailPreview("");
        }}
      />
      <FormField label="Event Title">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. End of Term Sports Day"
          className={inputCls}
        />
      </FormField>
      <div className="grid grid-cols-3 gap-3">
        <FormField label="Date">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={inputCls}
          />
        </FormField>
        <FormField label="Time">
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className={inputCls}
          />
        </FormField>
        <FormField label="Category">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={inputCls}
          >
            <option>Academic</option>
            <option>Sports</option>
            <option>Cultural</option>
            <option>Admin</option>
          </select>
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Location">
          <div className="relative">
            <MapPin
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
            />
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. School Grounds, Hall A"
              className={`${inputCls} pl-8`}
            />
          </div>
        </FormField>
        <FormField label="Target Audience">
          <select
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            className={inputCls}
          >
            <option value="ALL">Everyone</option>
            <option value="PARENTS">All Parents</option>
            <option value="STAFF">Staff</option>
            <option value="TEACHERS">Teachers</option>
          </select>
        </FormField>
      </div>

      {/* Classroom picker */}
      <FormField label="Classrooms (optional)">
        <div className="space-y-2">
          {/* Selected chips */}
          {selectedClassrooms.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedClassrooms.map((c) => (
                <span
                  key={c.id}
                  className="inline-flex items-center gap-1 body-font text-xs font-semibold bg-[#427AB5] text-white px-2.5 py-1 rounded-full"
                >
                  {c.name}
                  <button
                    onClick={() => toggleClassroom(c.id)}
                    className="ml-0.5 hover:opacity-70 transition-opacity"
                  >
                    <X size={10} />
                  </button>
                </span>
              ))}
            </div>
          )}
          {/* Search + dropdown */}
          <div className="relative">
            <div className="relative">
              <Search
                size={13}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
              />
              <input
                value={classroomSearch}
                onChange={(e) => {
                  setClassroomSearch(e.target.value);
                  setClassroomPickerOpen(true);
                }}
                onFocus={() => setClassroomPickerOpen(true)}
                onBlur={() => setTimeout(() => setClassroomPickerOpen(false), 150)}
                placeholder="Search classrooms…"
                className={`${inputCls} pl-8`}
              />
            </div>
            {classroomPickerOpen && (
              <div className="absolute z-20 mt-1 w-full bg-white border border-zinc-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                {loadingClassrooms ? (
                  <p className="body-font text-xs text-zinc-400 p-3">
                    Loading classrooms…
                  </p>
                ) : filteredClassrooms.length === 0 ? (
                  <p className="body-font text-xs text-zinc-400 p-3">
                    No classrooms found.
                  </p>
                ) : (
                  filteredClassrooms.map((c) => {
                    const selected = selectedClassroomIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        onClick={() => {
                          toggleClassroom(c.id);
                          setClassroomSearch("");
                          setClassroomPickerOpen(false);
                        }}
                        className={cn(
                          "w-full flex items-center justify-between px-3 py-2.5 body-font text-sm text-left hover:bg-zinc-50 transition-colors",
                          selected && "bg-blue-50",
                        )}
                      >
                        <div>
                          <span className="font-semibold text-zinc-800">
                            {c.name}
                          </span>
                          <span className="ml-2 text-xs text-zinc-400">
                            {c.gradeName}
                            {c.sectionName ? ` · ${c.sectionName}` : ""}
                          </span>
                        </div>
                        {selected && (
                          <Check
                            size={13}
                            className="text-[#427AB5] shrink-0"
                          />
                        )}
                      </button>
                    );
                  })
                )}
                <button
                  onClick={() => setClassroomPickerOpen(false)}
                  className="w-full text-left body-font text-xs text-zinc-400 px-3 py-2 hover:bg-zinc-50 border-t border-zinc-100"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      </FormField>

      <FormField label="Details">
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          placeholder="Describe the event…"
          className={textareaCls}
        />
      </FormField>
      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          disabled={saving}
          onClick={handlePublish}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1A1020] text-white px-5 py-2.5 body-font text-sm font-semibold hover:bg-zinc-800 transition-colors disabled:opacity-50"
        >
          <Send size={13} /> {saving ? "Publishing…" : "Publish Event"}
        </button>
      </div>
    </div>
  );
}

function MomentForm({ onSuccess }: { onSuccess?: () => void }) {
  const [caption, setCaption] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // classroom search
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [classQuery, setClassQuery] = useState("");
  const [showClassDrop, setShowClassDrop] = useState(false);
  const [selectedClass, setSelectedClass] = useState<Classroom | null>(null);

  useEffect(() => {
    getClassrooms()
      .then((r) => setClassrooms(r.items))
      .catch(() => {});
  }, []);

  const filteredClassrooms = classrooms.filter((c) =>
    `${c.name} ${c.gradeName}`.toLowerCase().includes(classQuery.toLowerCase()),
  );

  function addFiles(incoming: FileList | null) {
    if (!incoming) return;
    const valid = Array.from(incoming).filter((f) =>
      f.type.startsWith("image/"),
    );
    if (!valid.length) return;
    setFiles((prev) => {
      const merged = [...prev, ...valid].slice(0, 20);
      setPreviews(merged.map((f) => URL.createObjectURL(f)));
      return merged;
    });
  }

  function removeFile(idx: number) {
    setFiles((prev) => {
      URL.revokeObjectURL(previews[idx]);
      const next = prev.filter((_, i) => i !== idx);
      setPreviews(next.map((f) => URL.createObjectURL(f)));
      return next;
    });
  }

  function onDragOver(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(true);
  }

  function onDragLeave() {
    setIsDragging(false);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    addFiles(e.dataTransfer.files);
  }

  const handleShare = async () => {
    if (!caption.trim()) {
      setError("Caption is required.");
      return;
    }
    setError("");

    let photoUrls: string[] = [];

    if (files.length > 0) {
      setUploading(true);
      setUploadProgress(0);
      try {
        // Simulate chunked progress feel (real upload is single request)
        const tick = setInterval(
          () => setUploadProgress((p) => Math.min(p + 8, 85)),
          120,
        );
        photoUrls = await uploadMomentImages(files);
        clearInterval(tick);
        setUploadProgress(100);
      } catch (e: any) {
        setUploading(false);
        setError(e?.message ?? "Photo upload failed.");
        return;
      }
      setUploading(false);
    }

    setSaving(true);
    try {
      await api.post("/moments", {
        title: selectedClass
          ? `${selectedClass.name} — Moment`
          : caption.slice(0, 48) || "School Moment",
        caption,
        classLabel: selectedClass?.name ?? undefined,
        sectionId: selectedClass?.sectionId ?? undefined,
        photoUrls,
      });
      onSuccess?.();
    } catch (e: any) {
      setError(e?.message ?? "Failed to share moment.");
    } finally {
      setSaving(false);
    }
  };

  const busy = uploading || saving;

  return (
    <div className="space-y-4">
      {error && (
        <p className="body-font text-xs text-rose-500 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
          {error}
        </p>
      )}

      {/* ── Photo picker ── */}
      <div>
        <label className="body-font text-xs font-semibold text-zinc-500 mb-1.5 block">
          Photos <span className="text-zinc-300 font-normal">(up to 20)</span>
        </label>

        {/* Drop zone — only shown when no photos yet */}
        {files.length === 0 && (
          <label
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            className={cn(
              "flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed cursor-pointer transition-colors py-10",
              isDragging
                ? "border-[#1A1020] bg-zinc-50"
                : "border-zinc-200 bg-zinc-50/60 hover:border-zinc-300 hover:bg-zinc-50",
            )}
          >
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => addFiles(e.target.files)}
            />
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-zinc-200 shadow-sm">
              <ImagePlus size={22} className="text-zinc-400" />
            </div>
            <div className="text-center">
              <p className="body-font text-sm font-semibold text-zinc-600">
                Drop photos here or click to browse
              </p>
              <p className="body-font text-xs text-zinc-400 mt-0.5">
                JPEG · PNG · WebP · up to 10 MB each
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 shadow-sm">
              <Upload size={11} /> Select photos
            </span>
          </label>
        )}

        {/* Thumbnail grid — shown once photos are selected */}
        {files.length > 0 && (
          <div className="space-y-2">
            <div className="grid grid-cols-4 gap-2">
              {previews.map((src, i) => (
                <div
                  key={i}
                  className="relative group aspect-square rounded-xl overflow-hidden bg-zinc-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile(i)}
                    className="absolute top-1 right-1 h-5 w-5 flex items-center justify-center rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X size={10} />
                  </button>
                  {i === 0 && (
                    <span className="absolute bottom-1 left-1 body-font text-[9px] font-bold bg-black/50 text-white px-1.5 py-0.5 rounded-full">
                      Cover
                    </span>
                  )}
                </div>
              ))}

              {/* Add more button */}
              {files.length < 20 && (
                <label className="aspect-square rounded-xl border-2 border-dashed border-zinc-200 flex flex-col items-center justify-center cursor-pointer hover:border-zinc-300 hover:bg-zinc-50 transition-colors gap-1">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={(e) => addFiles(e.target.files)}
                  />
                  <Plus size={16} className="text-zinc-400" />
                  <span className="body-font text-[10px] text-zinc-400">
                    Add more
                  </span>
                </label>
              )}
            </div>

            <p className="body-font text-[11px] text-zinc-400">
              {files.length} photo{files.length !== 1 ? "s" : ""} selected
              {files.length > 1 ? " · first is the cover" : ""}
            </p>

            {uploading && (
              <div className="space-y-1">
                <div className="flex justify-between body-font text-[11px] text-zinc-500">
                  <span>Uploading…</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1A1020] rounded-full transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Caption ── */}
      <FormField label="Caption">
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          rows={3}
          placeholder="Share what happened in this moment…"
          className={textareaCls}
        />
      </FormField>

      {/* ── Class / Group searchable picker ── */}
      <div className="relative">
        <label className="body-font text-xs font-semibold text-zinc-500 mb-1.5 block">
          Class{" "}
          <span className="text-zinc-300 font-normal">
            (optional — leave blank for general)
          </span>
        </label>
        <div className="relative">
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
          />
          <input
            value={selectedClass ? selectedClass.name : classQuery}
            onChange={(e) => {
              setSelectedClass(null);
              setClassQuery(e.target.value);
              setShowClassDrop(true);
            }}
            onFocus={() => setShowClassDrop(true)}
            placeholder="Search class… (e.g. P5, S3 MCB)"
            className={`${inputCls} pl-8 pr-8`}
          />
          {selectedClass ? (
            <button
              type="button"
              onClick={() => {
                setSelectedClass(null);
                setClassQuery("");
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
            >
              <X size={12} />
            </button>
          ) : (
            <ChevronDown
              size={12}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
            />
          )}
        </div>

        {showClassDrop && !selectedClass && (
          <div className="absolute z-20 mt-1 w-full bg-white rounded-xl border border-zinc-200 shadow-lg overflow-hidden">
            <div className="max-h-48 overflow-y-auto">
              {/* General option */}
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setSelectedClass(null);
                  setClassQuery("");
                  setShowClassDrop(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 body-font text-sm text-left hover:bg-zinc-50"
              >
                <span className="h-6 w-6 flex items-center justify-center rounded-lg bg-zinc-100">
                  <Users size={12} className="text-zinc-500" />
                </span>
                <div>
                  <p className="font-semibold text-zinc-700">General</p>
                  <p className="text-[11px] text-zinc-400">
                    Visible to whole school
                  </p>
                </div>
              </button>

              {filteredClassrooms.length === 0 && classQuery && (
                <p className="px-3 py-2 body-font text-xs text-zinc-400">
                  No classes match "{classQuery}"
                </p>
              )}

              {filteredClassrooms.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setSelectedClass(c);
                    setClassQuery("");
                    setShowClassDrop(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 body-font text-sm text-left hover:bg-zinc-50"
                >
                  <span className="h-6 w-6 flex items-center justify-center rounded-lg bg-[#E8F0FE]">
                    <GraduationCap size={12} className="text-[#2F5FA1]" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-zinc-700 truncate">
                      {c.name}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {c.gradeName}
                      {c.teacherName ? ` · ${c.teacherName}` : ""}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div
        className="fixed inset-0 z-10"
        style={{ display: showClassDrop && !selectedClass ? "block" : "none" }}
        onClick={() => setShowClassDrop(false)}
      />

      {/* ── Submit ── */}
      <div className="flex items-center justify-between pt-2">
        {selectedClass ? (
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#E8F0FE] px-2.5 py-1 body-font text-xs font-semibold text-[#2F5FA1]">
            <GraduationCap size={11} /> {selectedClass.name}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 px-2.5 py-1 body-font text-xs font-semibold text-zinc-500">
            <Users size={11} /> General
          </span>
        )}
        <button
          disabled={busy}
          onClick={handleShare}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1A1020] text-white px-5 py-2.5 body-font text-sm font-semibold hover:bg-zinc-800 transition-colors disabled:opacity-50"
        >
          <Send size={13} />{" "}
          {uploading ? "Uploading…" : saving ? "Sharing…" : "Share Moment"}
        </button>
      </div>
    </div>
  );
}
