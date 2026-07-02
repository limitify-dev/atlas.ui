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
  Bell,
  LayoutGrid,
  ChevronRight,
  Trash2,
  BookOpen,
  GraduationCap,
  Pencil,
  Calculator,
  FlaskConical,
  Ruler,
  Microscope,
  Globe,
  BookMarked,
  PenLine,
  Trophy,
  Atom,
  Compass,
  Upload,
  ImagePlus,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import {
  getUpcomingEvents,
  createEvent,
  getEvents,
  type SchoolEvent,
} from "@/lib/events";
import {
  getMoments,
  uploadMomentImages,
  updateMoment,
  deleteMoment,
  type Moment as ApiMoment,
} from "@/lib/moments";
import { getClassrooms, type Classroom } from "@/lib/academics-config";
import { getUnreadCount } from "@/lib/chat";
import InboxPanel from "./InboxPanel";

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
type EventPost = {
  id: string;
  type: "event";
  title: string;
  body: string;
  date: string;
  time: string;
  location: string;
  audience: string;
  publishedAt: string;
  stats: { seen: number; rsvps: number };
};
type MomentPost = {
  id: string;
  type: "moment";
  title: string;
  caption: string;
  class: string;
  teacher: string;
  publishedAt: string;
  gradient: string;
  stats: { seen: number; likes: number };
};
type Post = AnnouncementPost | PollPost | EventPost | MomentPost;

// ─── API mappers ──────────────────────────────────────────────────────────────

function mapEventToPost(e: SchoolEvent): EventPost {
  return {
    id: e.id,
    type: "event",
    title: e.title,
    body: e.description ?? "",
    date: e.eventDate.slice(0, 10),
    time:
      e.time ??
      new Date(e.eventDate).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    location: e.location ?? "",
    audience:
      e.audience === "ALL"
        ? "Everyone"
        : e.audience === "PARENTS"
          ? "All Parents"
          : e.audience,
    publishedAt: e.createdAt.slice(0, 10),
    stats: { seen: 0, rsvps: 0 },
  };
}

function mapMomentToPost(m: ApiMoment): MomentPost {
  return {
    id: m.id,
    type: "moment",
    title: m.title,
    caption: m.caption ?? "",
    class: m.classLabel ?? "School",
    teacher: m.teacher.name,
    publishedAt: m.createdAt.slice(0, 10),
    gradient: "from-teal-400 to-cyan-600",
    stats: { seen: 0, likes: m.likeCount },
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
  },
  poll: {
    label: "Poll",
    Icon: BarChart2,
    color: "text-violet-700",
    bg: "bg-violet-50",
    border: "border-violet-200",
    barColor: "bg-violet-500",
    gradient: "from-violet-400 to-purple-600",
  },
  event: {
    label: "Event",
    Icon: CalendarDays,
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    barColor: "bg-emerald-500",
    gradient: "from-emerald-400 to-teal-600",
  },
  moment: {
    label: "Moment",
    Icon: Sparkles,
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
    barColor: "bg-amber-500",
    gradient: "from-amber-400 to-orange-500",
  },
};

const SECTION_COLS: Record<PostType, string> = {
  event: "grid-cols-2",
  poll: "grid-cols-2",
  announcement: "grid-cols-3",
  moment: "grid-cols-3",
};

const FEED_SECTIONS: { type: PostType; label: string; cols: string }[] = [
  { type: "event", label: "Events", cols: "grid-cols-2" },
  { type: "poll", label: "Polls", cols: "grid-cols-2" },
  { type: "announcement", label: "Announcements", cols: "grid-cols-3" },
  { type: "moment", label: "Moments", cols: "grid-cols-3" },
];

const AUDIENCES = [
  "All Parents",
  "All Students",
  "Everyone",
  "S4 & S5 Parents",
  "Primary Parents",
  "Nursery Parents",
  "S3 Parents",
];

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

function initials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

// ─── Empty Feed ──────────────────────────────────────────────────────────────

const EMPTY_FEED_ITEMS = [
  {
    emoji: "📣",
    label: "Announcement",
    type: "announcement" as const,
    color: "bg-violet-50 border-violet-100",
  },
  {
    emoji: "📅",
    label: "Event",
    type: "event" as const,
    color: "bg-blue-50 border-blue-100",
  },
  {
    emoji: "✨",
    label: "Moment",
    type: "moment" as const,
    color: "bg-teal-50 border-teal-100",
  },
];

function EmptyFeed({ onCompose }: { onCompose: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[420px] select-none">
      {/* Floating icons arrangement */}
      <div className="relative w-48 h-32 mb-6">
        <div className="absolute left-1/2 -translate-x-1/2 top-0 w-14 h-14 rounded-2xl bg-white border border-zinc-100 shadow-md flex items-center justify-center text-2xl rotate-[-6deg]">
          📣
        </div>
        <div className="absolute left-6 bottom-0 w-12 h-12 rounded-2xl bg-white border border-zinc-100 shadow-md flex items-center justify-center text-xl rotate-[8deg]">
          📅
        </div>
        <div className="absolute right-6 bottom-0 w-12 h-12 rounded-2xl bg-white border border-zinc-100 shadow-md flex items-center justify-center text-xl rotate-[-4deg]">
          ✨
        </div>
        <div className="absolute left-1/2 -translate-x-1/2 bottom-2 w-9 h-9 rounded-xl bg-white border border-zinc-100 shadow-sm flex items-center justify-center text-base rotate-[12deg]">
          📊
        </div>
      </div>

      <p className="atlas-font text-xl font-black text-[#1A1020] mb-1">
        Nothing here yet
      </p>
      <p className="body-font text-sm text-zinc-400 text-center max-w-xs mb-6">
        Your school feed is quiet. Be the first to post an announcement, share a
        moment, or schedule an event.
      </p>

      {/* Quick-start cards */}
      {/* <div className="flex gap-2.5">
        {EMPTY_FEED_ITEMS.map(({ emoji, label, color }) => (
          <button
            key={label}
            onClick={onCompose}
            className={cn(
              "flex flex-col items-center gap-2 px-4 py-3.5 rounded-2xl border body-font text-xs font-semibold text-zinc-600 hover:shadow-sm transition-all",
              color,
            )}
          >
            <span className="text-xl">{emoji}</span>
            {label}
          </button>
        ))}
      </div> */}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AtlasConnectSketch() {
  const [nav, setNav] = useState<NavSection>("announcements");
  const [composeType, setComposeType] = useState<PostType>("announcement");
  const [composeReturnTo, setComposeReturnTo] = useState<NavSection>("moments");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [selectedMomentId, setSelectedMomentId] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [eventCat, setEventCat] = useState("All");

  // Moment edit
  const [editingMomentId, setEditingMomentId] = useState<string | null>(null);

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
      const [eventsRes, momentsRes, announcementsRes] =
        await Promise.allSettled([
          getEvents(),
          getMoments(),
          api.get<any[]>("/announcements"),
        ]);

      if (eventsRes.status === "fulfilled") {
        setEvents(eventsRes.value);
      }

      const momentPosts: Post[] =
        momentsRes.status === "fulfilled"
          ? momentsRes.value.map(mapMomentToPost)
          : [];
      const announcementPosts: AnnouncementPost[] =
        announcementsRes.status === "fulfilled"
          ? (announcementsRes.value.data ?? []).map(mapAnnouncementToPost)
          : [];

      setAnnouncements(announcementPosts);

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

      // posts only used for polls section (future endpoint)
      setPosts([]);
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

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-zinc-50 overflow-hidden">
      {/* ── Sidebar ──────────────────────────────────────────────────────── */}
      <aside className="w-52 shrink-0 bg-white border-r border-zinc-200 flex flex-col">
        <div className="p-3">
          <button
            onClick={() => setNav("compose")}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#427AB5] text-white px-4 py-2.5 body-font text-xs font-semibold hover:bg-sky-600 transition-colors"
          >
            <Plus size={13} /> New Post
          </button>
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
                AD
              </span>
            </div>
            <div className="min-w-0">
              <p className="body-font text-xs font-semibold text-zinc-700 truncate">
                Admin
              </p>
              <p className="body-font text-[10px] text-zinc-400 truncate">
                atlas.school.rw
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Content ──────────────────────────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden">
        {/* COMPOSE */}
        {nav === "compose" && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="bg-white border-b border-zinc-100 px-6 py-4 flex items-center gap-3 shrink-0">
              <button
                onClick={() => setNav(composeReturnTo)}
                className="inline-flex items-center gap-1 body-font text-sm text-zinc-400 hover:text-zinc-700 transition-colors"
              >
                <ArrowLeft size={14} />
              </button>
              <p className="atlas-font text-base font-black text-[#1A1020]">
                New Post
              </p>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 max-w-2xl mx-auto w-full space-y-5">
              {/* Type picker */}
              <div className="grid grid-cols-4 gap-3">
                {(
                  ["announcement", "poll", "event", "moment"] as PostType[]
                ).map((type) => {
                  const cfg = TYPE_CONFIG[type];
                  const Icon = cfg.Icon;
                  const active = composeType === type;
                  return (
                    <button
                      key={type}
                      onClick={() => setComposeType(type)}
                      className={cn(
                        "flex flex-col items-center gap-2 py-4 px-2 rounded-xl border-2 transition-all",
                        active
                          ? `${cfg.border} ${cfg.bg}`
                          : "border-zinc-100 bg-white hover:border-zinc-200",
                      )}
                    >
                      <div
                        className={cn(
                          "w-9 h-9 rounded-full flex items-center justify-center",
                          active ? cfg.bg : "bg-zinc-100",
                        )}
                      >
                        <Icon
                          size={16}
                          className={active ? cfg.color : "text-zinc-400"}
                        />
                      </div>
                      <span
                        className={cn(
                          "body-font text-xs font-semibold",
                          active ? cfg.color : "text-zinc-400",
                        )}
                      >
                        {cfg.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Forms */}
              {composeType === "announcement" && (
                <AnnouncementForm
                  onSuccess={() => {
                    loadFeed();
                    setNav("announcements");
                  }}
                />
              )}
              {composeType === "poll" && (
                <PollForm options={pollOptions} setOptions={setPollOptions} />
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
        )}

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
                          <div className="bg-white rounded-xl border border-zinc-200 p-4 hover:border-zinc-300 hover:shadow-sm transition-all">
                            <div className="flex items-start justify-between gap-3 mb-2">
                              <div className="flex-1 min-w-0">
                                <p className="atlas-font font-black text-[#1A1020] text-sm leading-snug">
                                  {ann.title}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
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
                                <button
                                  onClick={() =>
                                    setEditingAnnId(
                                      editingAnnId === ann.id ? null : ann.id,
                                    )
                                  }
                                  className="p-1 rounded-lg hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 transition-colors"
                                  title="Edit announcement"
                                >
                                  <Pencil size={12} />
                                </button>
                              </div>
                            </div>
                            <p className="body-font text-xs text-zinc-500 leading-relaxed line-clamp-3">
                              {ann.body}
                            </p>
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
                            <div className="mt-3 flex items-center gap-3 body-font text-[11px] text-zinc-400">
                              <span className="flex items-center gap-1">
                                <Eye size={11} /> {ann.stats.seen} seen
                              </span>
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
                        className="bg-white rounded-xl border border-zinc-200 overflow-hidden text-left hover:border-zinc-300 hover:shadow-sm transition-all group"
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
                        <PostCard key={p.id} post={p} />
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
              return (
                <div className="flex-1 flex flex-col overflow-hidden">
                  <div className="bg-white border-b border-zinc-100 px-6 py-3.5 flex items-center justify-between shrink-0">
                    <button
                      onClick={() => setSelectedEventId(null)}
                      className="inline-flex items-center gap-1.5 body-font text-sm font-semibold text-zinc-400 hover:text-[#1A1020] transition-colors"
                    >
                      <ArrowLeft size={15} /> Events
                    </button>
                    <span className="body-font text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full">
                      {selectedEvent.category ?? "Event"}
                    </span>
                  </div>
                  <div className="flex-1 overflow-y-auto">
                    <div className="h-48 bg-linear-to-br from-emerald-400 to-teal-600 relative">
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
                        const d = new Date(event.eventDate);
                        return (
                          <button
                            key={event.id}
                            onClick={() => setSelectedEventId(event.id)}
                            className="bg-white rounded-xl border border-zinc-200 overflow-hidden text-left hover:border-zinc-300 hover:shadow-sm transition-all group"
                          >
                            {/* Date banner */}
                            <div className="bg-linear-to-br from-emerald-500 to-teal-600 px-4 py-3 flex items-center gap-3">
                              <div className="bg-white/20 backdrop-blur-sm rounded-xl px-3 py-2 text-center min-w-[3rem]">
                                <p className="atlas-font text-xl font-black text-white leading-none">
                                  {d.getDate()}
                                </p>
                                <p className="body-font text-[10px] font-bold text-white/80 uppercase">
                                  {d.toLocaleString("en-US", {
                                    month: "short",
                                  })}
                                </p>
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="atlas-font text-sm font-black text-white leading-tight line-clamp-2">
                                  {event.title}
                                </p>
                                {event.time && (
                                  <p className="body-font text-[10px] text-white/70 mt-0.5 flex items-center gap-1">
                                    <Clock size={9} /> {event.time}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="p-3 space-y-1.5">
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
                              <div className="flex items-center gap-2 pt-1">
                                {event.category && (
                                  <span className="body-font text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full uppercase tracking-wide">
                                    {event.category}
                                  </span>
                                )}
                                <span className="body-font text-[9px] text-zinc-400">
                                  {event.audience === "ALL"
                                    ? "Everyone"
                                    : event.audience === "PARENTS"
                                      ? "Parents"
                                      : event.audience}
                                </span>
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

function PostCard({ post, onClick }: { post: Post; onClick?: () => void }) {
  const cfg = TYPE_CONFIG[post.type];
  const Icon = cfg.Icon;

  return (
    <div
      onClick={onClick}
      className={cn(
        "bg-white rounded-2xl border border-zinc-200 overflow-hidden transition-colors group",
        onClick && "cursor-pointer hover:border-zinc-300 hover:shadow-sm",
      )}
    >
      {/* Banner for events and moments */}
      {(post.type === "event" || post.type === "moment") && (
        <div className={`h-28 bg-linear-to-br ${cfg.gradient} relative`}>
          <div className="absolute inset-0 bg-black/10" />
          {post.type === "event" && (
            <div className="absolute bottom-3 left-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 body-font text-[11px] font-semibold text-white bg-white/20 backdrop-blur-sm px-2.5 py-1 rounded-full">
                <CalendarDays size={10} /> {fmtDate((post as EventPost).date)} ·{" "}
                {(post as EventPost).time}
              </span>
              <span className="inline-flex items-center gap-1 body-font text-[11px] font-semibold text-white bg-white/20 backdrop-blur-sm px-2.5 py-1 rounded-full">
                <MapPin size={10} /> {(post as EventPost).location}
              </span>
            </div>
          )}
          {post.type === "moment" && (
            <div className="absolute inset-0 flex items-center justify-center opacity-20">
              <Camera size={36} className="text-white" />
            </div>
          )}
        </div>
      )}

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
            {post.type !== "moment" && (
              <span className="flex items-center gap-1">
                <Users size={10} />{" "}
                {(post as AnnouncementPost | PollPost | EventPost).audience}
              </span>
            )}
            {post.type === "moment" && (
              <span>{(post as MomentPost).class}</span>
            )}
            <span>{fmtDate(post.publishedAt)}</span>
          </div>
        </div>

        {/* Title */}
        <p className="atlas-font font-black text-[#1A1020] text-base leading-snug">
          {post.title}
        </p>

        {/* Body */}
        {post.type === "announcement" && (
          <p className="body-font text-xs text-zinc-500 mt-2 line-clamp-2 leading-relaxed">
            {(post as AnnouncementPost).body}
          </p>
        )}
        {post.type === "moment" && (
          <p className="body-font text-xs text-zinc-500 mt-2 line-clamp-2 leading-relaxed">
            {(post as MomentPost).caption}
          </p>
        )}
        {post.type === "event" && (
          <p className="body-font text-xs text-zinc-500 mt-2 line-clamp-2 leading-relaxed">
            {(post as EventPost).body}
          </p>
        )}

        {/* Poll options */}
        {post.type === "poll" &&
          (() => {
            const p = post as PollPost;
            const total = p.options.reduce((s, o) => s + o.votes, 0);
            return (
              <div className="mt-3 space-y-2">
                {p.options.map((opt) => {
                  const pct = total ? Math.round((opt.votes / total) * 100) : 0;
                  return (
                    <div key={opt.label}>
                      <div className="flex justify-between body-font text-[11px] mb-1">
                        <span className="text-zinc-600">{opt.label}</span>
                        <span className="font-bold text-violet-700">
                          {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                        <div
                          className="h-1.5 bg-violet-400 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                <p className="body-font text-[10px] text-zinc-400 mt-1">
                  Closes {fmtDate(p.deadline)}
                </p>
              </div>
            );
          })()}

        {/* Stats row */}
        <div className="mt-3 pt-3 border-t border-zinc-100 flex items-center gap-4 body-font text-[11px] text-zinc-400">
          <span className="flex items-center gap-1">
            <Eye size={11} /> {post.stats.seen} seen
          </span>
          {post.type === "poll" && (
            <span className="flex items-center gap-1">
              <BarChart2 size={11} /> {(post as PollPost).stats.responses}{" "}
              responded
            </span>
          )}
          {post.type === "event" && (
            <span className="flex items-center gap-1">
              <Check size={11} /> {(post as EventPost).stats.rsvps} RSVPs
            </span>
          )}
          {post.type === "moment" && (
            <span className="flex items-center gap-1">
              <Heart size={11} /> {(post as MomentPost).stats.likes} likes
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Message Bubble ───────────────────────────────────────────────────────────

// ─── Post Detail ──────────────────────────────────────────────────────────────

function PostDetail({ post, onBack }: { post: Post; onBack: () => void }) {
  const cfg = TYPE_CONFIG[post.type];
  const Icon = cfg.Icon;

  return (
    <>
      {/* Detail header */}
      <div className="bg-white border-b border-zinc-100 px-6 py-3.5 flex items-center justify-between shrink-0">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 body-font text-sm font-semibold text-zinc-400 hover:text-[#1A1020] transition-colors"
        >
          <ArrowLeft size={15} /> Feed
        </button>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 body-font text-xs font-bold px-2.5 py-1 rounded-full border",
            cfg.color,
            cfg.bg,
            cfg.border,
          )}
        >
          <Icon size={11} /> {cfg.label}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Banner — events get a gradient cover */}
        {post.type === "event" && (
          <div
            className={`h-56 bg-linear-to-br ${cfg.gradient} relative shrink-0`}
          >
            <div className="absolute inset-0 bg-black/25" />
            <div className="absolute bottom-0 left-0 right-0 px-8 py-6 bg-linear-to-t from-black/70 to-transparent">
              <p className="atlas-font text-2xl font-black text-white leading-tight">
                {post.title}
              </p>
              <div className="flex flex-wrap gap-2 mt-2">
                <span className="inline-flex items-center gap-1 body-font text-xs font-semibold text-white bg-white/20 backdrop-blur-sm px-2.5 py-1 rounded-full">
                  <CalendarDays size={11} /> {fmtDate((post as EventPost).date)}{" "}
                  · {(post as EventPost).time}
                </span>
                <span className="inline-flex items-center gap-1 body-font text-xs font-semibold text-white bg-white/20 backdrop-blur-sm px-2.5 py-1 rounded-full">
                  <MapPin size={11} /> {(post as EventPost).location}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Coloured accent strip — announcements & polls */}
        {(post.type === "announcement" || post.type === "poll") && (
          <div className={`h-2 bg-linear-to-r ${cfg.gradient}`} />
        )}

        {/* Content body */}
        <div className="px-8 py-6 bg-white space-y-5">
          {/* Meta row */}
          <div className="flex items-center gap-3 body-font text-xs text-zinc-400">
            {post.type !== "moment" && (
              <span className="inline-flex items-center gap-1">
                <Users size={11} />{" "}
                {(post as AnnouncementPost | PollPost | EventPost).audience}
              </span>
            )}
            <span>{fmtDate(post.publishedAt)}</span>
            <span className="inline-flex items-center gap-1">
              <Eye size={11} /> {post.stats.seen} seen
            </span>
          </div>

          {/* Title (for non-events, since events show it on the cover) */}
          {post.type !== "event" && (
            <p className="atlas-font text-2xl font-black text-[#1A1020] leading-tight">
              {post.title}
            </p>
          )}

          {/* Announcement body */}
          {post.type === "announcement" && (
            <p className="body-font text-sm text-zinc-600 leading-relaxed">
              {(post as AnnouncementPost).body}
            </p>
          )}

          {/* Event body */}
          {post.type === "event" && (
            <>
              <p className="body-font text-sm text-zinc-600 leading-relaxed">
                {(post as EventPost).body}
              </p>
              <div className="flex items-center gap-2 pt-1">
                <span className="body-font text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full inline-flex items-center gap-1">
                  <Check size={11} /> {(post as EventPost).stats.rsvps} RSVPs
                </span>
              </div>
            </>
          )}

          {/* Poll body */}
          {post.type === "poll" &&
            (() => {
              const p = post as PollPost;
              const total = p.options.reduce((s, o) => s + o.votes, 0);
              return (
                <div className="space-y-5">
                  <p className="body-font text-sm text-zinc-600 leading-relaxed">
                    {p.question}
                  </p>
                  <div className="space-y-3.5">
                    {p.options.map((opt) => {
                      const pct = total
                        ? Math.round((opt.votes / total) * 100)
                        : 0;
                      return (
                        <div key={opt.label}>
                          <div className="flex justify-between body-font text-sm mb-1.5">
                            <span className="text-zinc-700 font-medium">
                              {opt.label}
                            </span>
                            <span className="font-bold text-violet-700">
                              {pct}%{" "}
                              <span className="text-zinc-400 font-normal text-xs">
                                · {opt.votes} votes
                              </span>
                            </span>
                          </div>
                          <div className="h-2.5 bg-zinc-100 rounded-full overflow-hidden">
                            <div
                              className="h-2.5 bg-violet-400 rounded-full transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-4 body-font text-xs text-zinc-400 pt-1">
                    <span className="flex items-center gap-1">
                      <BarChart2 size={11} /> {p.stats.responses} responses
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={11} /> Closes {fmtDate(p.deadline)}
                    </span>
                  </div>
                </div>
              );
            })()}
        </div>
      </div>
    </>
  );
}

// ─── Chat Background ──────────────────────────────────────────────────────────

const CHAT_BG_ICONS: {
  Icon: React.ElementType;
  top: string;
  left: string;
  size: number;
  deg: number;
}[] = [
  { Icon: BookOpen, top: "3%", left: "6%", size: 13, deg: -12 },
  { Icon: Pencil, top: "7%", left: "39%", size: 11, deg: 20 },
  { Icon: GraduationCap, top: "4%", left: "73%", size: 14, deg: -5 },
  { Icon: Calculator, top: "14%", left: "19%", size: 12, deg: 8 },
  { Icon: FlaskConical, top: "11%", left: "56%", size: 11, deg: -18 },
  { Icon: Globe, top: "18%", left: "86%", size: 13, deg: 5 },
  { Icon: BookMarked, top: "27%", left: "8%", size: 12, deg: 15 },
  { Icon: Ruler, top: "24%", left: "43%", size: 11, deg: -30 },
  { Icon: Microscope, top: "30%", left: "69%", size: 12, deg: 10 },
  { Icon: PenLine, top: "38%", left: "26%", size: 11, deg: -8 },
  { Icon: Trophy, top: "35%", left: "79%", size: 12, deg: 5 },
  { Icon: Atom, top: "45%", left: "13%", size: 13, deg: 20 },
  { Icon: Compass, top: "43%", left: "51%", size: 11, deg: -15 },
  { Icon: BookOpen, top: "48%", left: "88%", size: 12, deg: 30 },
  { Icon: Calculator, top: "55%", left: "31%", size: 12, deg: -5 },
  { Icon: GraduationCap, top: "58%", left: "66%", size: 14, deg: 8 },
  { Icon: FlaskConical, top: "65%", left: "6%", size: 11, deg: -20 },
  { Icon: Globe, top: "63%", left: "46%", size: 12, deg: 12 },
  { Icon: Ruler, top: "69%", left: "81%", size: 11, deg: -10 },
  { Icon: BookMarked, top: "75%", left: "21%", size: 12, deg: 5 },
  { Icon: PenLine, top: "73%", left: "59%", size: 11, deg: -25 },
  { Icon: Atom, top: "81%", left: "36%", size: 12, deg: 15 },
  { Icon: Trophy, top: "79%", left: "91%", size: 11, deg: -8 },
  { Icon: Microscope, top: "88%", left: "14%", size: 13, deg: 10 },
  { Icon: Pencil, top: "85%", left: "71%", size: 11, deg: -18 },
  { Icon: Compass, top: "93%", left: "49%", size: 12, deg: 22 },
  { Icon: BookOpen, top: "95%", left: "26%", size: 11, deg: -3 },
  { Icon: Calculator, top: "91%", left: "83%", size: 13, deg: 7 },
];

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

function AudienceSelect() {
  return (
    <select className={inputCls}>
      {AUDIENCES.map((a) => (
        <option key={a}>{a}</option>
      ))}
    </select>
  );
}

function PublishBar({ label = "Publish" }: { label?: string }) {
  return (
    <div className="flex items-center justify-end gap-2 pt-2">
      <button className="body-font text-sm text-zinc-400 px-4 py-2 hover:text-zinc-600 transition-colors">
        Save draft
      </button>
      <button className="inline-flex items-center gap-2 rounded-xl bg-[#1A1020] text-white px-5 py-2.5 body-font text-sm font-semibold hover:bg-zinc-800 transition-colors">
        <Send size={13} /> {label}
      </button>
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
    if (!title.trim() || !content.trim()) {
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
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={4}
          className={textareaCls}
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

function AnnouncementForm({ onSuccess }: { onSuccess?: () => void }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [audience, setAudience] = useState("ALL");
  const [expiresAt, setExpiresAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handlePublish = async (status: "DRAFT" | "ACTIVE") => {
    if (!title.trim() || !content.trim()) {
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
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={6}
          placeholder="Write your announcement…"
          className={textareaCls}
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
}: {
  options: string[];
  setOptions: (o: string[]) => void;
}) {
  return (
    <div className="space-y-4">
      <FormField label="Question">
        <input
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
        <FormField label="Deadline">
          <input type="date" className={inputCls} />
        </FormField>
        <FormField label="Audience">
          <AudienceSelect />
        </FormField>
      </div>
      <PublishBar label="Publish Poll" />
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

      await createEvent({
        title,
        eventDate: new Date(date).toISOString(),
        time: time || undefined,
        location: location || undefined,
        description: description || undefined,
        category,
        gradeTarget,
        audience,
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
