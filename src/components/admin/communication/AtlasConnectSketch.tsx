"use client";

import { useState } from "react";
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
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────────────────────────

type PostType = "announcement" | "poll" | "event" | "moment";
type NavSection = "feed" | "compose" | "inbox" | "moments";

type AnnouncementPost = {
  id: string;
  type: "announcement";
  title: string;
  body: string;
  audience: string;
  publishedAt: string;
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

type Thread = {
  id: string;
  name: string;
  role: string;
  child: string;
  preview: string;
  time: string;
  unread: number;
};

// ─── Mock data ────────────────────────────────────────────────────────────────

const POSTS: Post[] = [
  {
    id: "p1",
    type: "event",
    title: "End of Term Sports Day",
    body: "Join us for the annual sports day celebration! Parents and guardians are warmly invited to cheer on our students.",
    date: "2026-05-30",
    time: "8:00 AM",
    location: "School Grounds",
    audience: "All Parents",
    publishedAt: "2026-05-15",
    stats: { seen: 312, rsvps: 89 },
  },
  {
    id: "p2",
    type: "poll",
    title: "Preferred Parent-Teacher Meeting Slot",
    question:
      "Which time slot works best for the upcoming parent-teacher meetings?",
    options: [
      { label: "Morning (8–10 AM)", votes: 45 },
      { label: "Afternoon (2–4 PM)", votes: 67 },
      { label: "Evening (5–7 PM)", votes: 38 },
    ],
    audience: "S4 & S5 Parents",
    deadline: "2026-05-20",
    publishedAt: "2026-05-14",
    stats: { seen: 150, responses: 150 },
  },
  {
    id: "p3",
    type: "announcement",
    title: "Term 3 Fee Payment Reminder",
    body: "Dear Parents, Term 3 school fees are due by 31st May 2026. Early payment is encouraged to avoid any inconvenience to your child's academic progress. Kindly visit the bursar's office or use the school payment portal.",
    audience: "All Parents",
    publishedAt: "2026-05-12",
    stats: { seen: 498 },
  },
  {
    id: "p4",
    type: "moment",
    title: "Science Lab Day — P5 A",
    caption:
      "Our P5 A students had an incredible time exploring chemical reactions in the lab today! Their curiosity and enthusiasm made it a great session 🔬",
    class: "P5 A",
    teacher: "Gaspard Ndagijimana",
    publishedAt: "2026-05-10",
    gradient: "from-teal-400 to-cyan-600",
    stats: { seen: 201, likes: 87 },
  },
  {
    id: "p5",
    type: "announcement",
    title: "Public Holiday — School Closed 1st June",
    body: "Please note that school will be closed on 1st June 2026 in observance of the national public holiday. Normal classes resume on 2nd June 2026.",
    audience: "Everyone",
    publishedAt: "2026-05-08",
    stats: { seen: 601 },
  },
];

const THREADS: Thread[] = [
  {
    id: "t1",
    name: "Claudine Ingabire",
    role: "Parent · Eric Ndayisaba",
    child: "P1 A",
    preview:
      "Good morning, I would like to inquire about the upcoming sports day schedule.",
    time: "10:23 AM",
    unread: 2,
  },
  {
    id: "t2",
    name: "Jean-Pierre Habimana",
    role: "Parent · Diane Ingabire",
    child: "S4 MCB",
    preview: "Thank you for the update regarding the fees.",
    time: "Yesterday",
    unread: 0,
  },
  {
    id: "t3",
    name: "Sandrine Mukamana",
    role: "Parent · Kevin Nkurunziza",
    child: "S3 A",
    preview: "My son will arrive late tomorrow due to a medical appointment.",
    time: "Mon",
    unread: 1,
  },
  {
    id: "t4",
    name: "Augustin Nkurikiyimfura",
    role: "Parent · Alexis Nkurikiyimfura",
    child: "S4 MCB",
    preview: "Could I please get a copy of last term's report card?",
    time: "Sun",
    unread: 0,
  },
];

const MOMENTS = [
  {
    id: "m1",
    title: "Science Lab Day",
    class: "P5 A",
    teacher: "Gaspard Ndagijimana",
    caption:
      "Students exploring chemical reactions in the lab today! Their curiosity and enthusiasm made it a truly memorable session. From mixing solutions to observing colour changes — every student was fully engaged 🔬",
    likes: 34,
    time: "2h ago",
    gradient: "from-teal-400 to-cyan-600",
    photos: [
      "from-teal-300 to-cyan-500",
      "from-cyan-400 to-teal-600",
      "from-teal-500 to-emerald-600",
      "from-sky-400 to-cyan-600",
      "from-teal-400 to-blue-500",
    ],
  },
  {
    id: "m2",
    title: "Football Win vs. Kacyiru",
    class: "S3",
    teacher: "Olivier Nshimiyimana",
    caption:
      "We won 3–1 against Kacyiru Secondary! Proud of every single player who gave their all on the pitch. The crowd was incredible and the team spirit was something special 🏆",
    likes: 67,
    time: "Yesterday",
    gradient: "from-green-400 to-emerald-600",
    photos: [
      "from-green-300 to-emerald-500",
      "from-emerald-400 to-green-600",
      "from-lime-400 to-green-600",
      "from-green-500 to-teal-600",
      "from-emerald-300 to-lime-500",
      "from-green-400 to-emerald-700",
    ],
  },
  {
    id: "m3",
    title: "Maths Olympiad Prep",
    class: "S4 MCB",
    teacher: "Jean Hakizimana",
    caption:
      "Final preparation session before the national competition. These students have put in weeks of hard work and dedication. We are incredibly proud — they are more than ready! 📐",
    likes: 22,
    time: "2 days ago",
    gradient: "from-violet-400 to-purple-600",
    photos: [
      "from-violet-300 to-purple-500",
      "from-purple-400 to-violet-600",
      "from-indigo-400 to-violet-600",
      "from-violet-500 to-fuchsia-600",
    ],
  },
  {
    id: "m4",
    title: "Library Reading Hour",
    class: "P3 A",
    teacher: "Isabelle Mukagatare",
    caption:
      "Quiet, focused, and curious minds at work. Our P3 A students spent a wonderful reading hour in the library today — choosing books they love and diving into new worlds 📚",
    likes: 41,
    time: "3 days ago",
    gradient: "from-amber-400 to-orange-500",
    photos: [
      "from-amber-300 to-orange-400",
      "from-orange-400 to-amber-600",
      "from-yellow-400 to-amber-600",
      "from-amber-500 to-red-500",
      "from-orange-300 to-yellow-500",
    ],
  },
];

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

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AtlasConnectSketch() {
  const [nav, setNav] = useState<NavSection>("feed");
  const [feedFilter, setFeedFilter] = useState<PostType | "all">("all");
  const [selectedThread, setSelectedThread] = useState<string>("t1");
  const [replyText, setReplyText] = useState("");
  const [composeType, setComposeType] = useState<PostType>("announcement");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [selectedMomentId, setSelectedMomentId] = useState<string | null>(null);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);

  const filteredPosts =
    feedFilter === "all" ? POSTS : POSTS.filter((p) => p.type === feedFilter);
  const thread = THREADS.find((t) => t.id === selectedThread);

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
              { id: "feed", icon: LayoutGrid, label: "Feed" },
              {
                id: "inbox",
                icon: MessageCircle,
                label: "Inbox",
                badge: THREADS.filter((t) => t.unread > 0).length,
              },
              { id: "moments", icon: Sparkles, label: "Moments" },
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
        {/* FEED */}
        {nav === "feed" &&
          (() => {
            const activePost = selectedPostId
              ? POSTS.find((p) => p.id === selectedPostId)
              : null;

            if (activePost) {
              return (
                <div className="flex-1 flex flex-col overflow-hidden">
                  <PostDetail
                    post={activePost}
                    onBack={() => setSelectedPostId(null)}
                  />
                </div>
              );
            }

            return (
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Feed header */}
                <div className="bg-white border-b border-zinc-100 px-6 py-4 flex items-center justify-between shrink-0">
                  <p className="atlas-font text-base font-black text-[#1A1020]">
                    Feed
                  </p>
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        "all",
                        "announcement",
                        "poll",
                        "event",
                        "moment",
                      ] as const
                    ).map((f) => {
                      const cfg = f !== "all" ? TYPE_CONFIG[f] : null;
                      const Icon = cfg?.Icon;
                      return (
                        <button
                          key={f}
                          onClick={() => setFeedFilter(f)}
                          className={cn(
                            "inline-flex items-center gap-1 body-font text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors",
                            feedFilter === f
                              ? f === "all"
                                ? "bg-[#427AB5] text-white border-[#427AB5]"
                                : `${cfg!.bg} ${cfg!.color} ${cfg!.border}`
                              : "border-zinc-200 text-zinc-500 hover:border-zinc-300 bg-white",
                          )}
                        >
                          {Icon && <Icon size={10} />}
                          {f === "all" ? "All" : cfg!.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Feed scroll */}
                <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
                  {feedFilter !== "all" ? (
                    <div className={cn("grid gap-3", SECTION_COLS[feedFilter])}>
                      {filteredPosts.map((post) => (
                        <PostCard
                          key={post.id}
                          post={post}
                          onClick={() => setSelectedPostId(post.id)}
                        />
                      ))}
                    </div>
                  ) : (
                    FEED_SECTIONS.map(({ type, label, cols }) => {
                      const posts = POSTS.filter((p) => p.type === type);
                      if (!posts.length) return null;
                      const cfg = TYPE_CONFIG[type];
                      const Icon = cfg.Icon;
                      return (
                        <div key={type}>
                          <div className="flex items-center gap-2.5 mb-3">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 body-font text-[11px] font-bold uppercase tracking-widest",
                                cfg.color,
                              )}
                            >
                              <Icon size={11} /> {label}
                            </span>
                            <span className="body-font text-xs text-zinc-300">
                              {posts.length}
                            </span>
                            <div className="flex-1 h-px bg-zinc-100" />
                          </div>
                          <div className={cn("grid gap-3", cols)}>
                            {posts.map((post) => (
                              <PostCard
                                key={post.id}
                                post={post}
                                onClick={() => setSelectedPostId(post.id)}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })()}

        {/* COMPOSE */}
        {nav === "compose" && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="bg-white border-b border-zinc-100 px-6 py-4 flex items-center gap-3 shrink-0">
              <button
                onClick={() => setNav("feed")}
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
              {composeType === "announcement" && <AnnouncementForm />}
              {composeType === "poll" && (
                <PollForm options={pollOptions} setOptions={setPollOptions} />
              )}
              {composeType === "event" && <EventForm />}
              {composeType === "moment" && <MomentForm />}
            </div>
          </div>
        )}

        {/* INBOX */}
        {nav === "inbox" && (
          <>
            {/* Thread list */}
            <div className="w-72 shrink-0 bg-white border-r border-zinc-200 flex flex-col">
              <div className="px-4 py-4 border-b border-zinc-100">
                <p className="atlas-font text-base font-black text-[#1A1020] mb-3">
                  Inbox
                </p>
                <div className="relative">
                  <Search
                    size={13}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                  />
                  <input
                    placeholder="Search conversations…"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-8 pr-3 py-2 body-font text-xs outline-none text-zinc-700 placeholder-zinc-400"
                  />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
                {THREADS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setSelectedThread(t.id)}
                    className={cn(
                      "w-full text-left px-3 py-3 rounded-xl transition-colors",
                      selectedThread === t.id
                        ? "bg-[#427AB5] text-white"
                        : "hover:bg-zinc-50",
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center shrink-0 body-font text-[10px] font-bold",
                          selectedThread === t.id
                            ? "bg-white/20 text-white"
                            : "bg-zinc-100 text-zinc-600",
                        )}
                      >
                        {initials(t.name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <p
                            className={cn(
                              "body-font text-xs font-semibold truncate",
                              selectedThread === t.id
                                ? "text-white"
                                : "text-[#1A1020]",
                            )}
                          >
                            {t.name}
                          </p>
                          <span
                            className={cn(
                              "body-font text-[10px] shrink-0",
                              selectedThread === t.id
                                ? "text-zinc-300"
                                : "text-zinc-400",
                            )}
                          >
                            {t.time}
                          </span>
                        </div>
                        <p
                          className={cn(
                            "body-font text-[10px] mt-0.5 truncate",
                            selectedThread === t.id
                              ? "text-zinc-300"
                              : "text-zinc-500",
                          )}
                        >
                          {t.role}
                        </p>
                        <p
                          className={cn(
                            "body-font text-[10px] mt-0.5 truncate",
                            selectedThread === t.id
                              ? "text-zinc-400"
                              : "text-zinc-400",
                          )}
                        >
                          {t.preview}
                        </p>
                      </div>
                      {t.unread > 0 && selectedThread !== t.id && (
                        <span className="shrink-0 w-4 h-4 rounded-full bg-rose-500 text-white body-font text-[9px] font-bold flex items-center justify-center">
                          {t.unread}
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Conversation */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {thread && (
                <>
                  <div className="bg-white border-b border-zinc-100 px-5 py-3.5 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center body-font text-[10px] font-bold text-zinc-600">
                        {initials(thread.name)}
                      </div>
                      <div>
                        <p className="body-font text-sm font-semibold text-[#1A1020]">
                          {thread.name}
                        </p>
                        <p className="body-font text-[10px] text-zinc-400">
                          {thread.role} · {thread.child}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex-1 relative overflow-hidden bg-zinc-50">
                    <ChatBackground />
                    <div className="absolute inset-0 overflow-y-auto p-5 space-y-3">
                      <MsgBubble from="parent" text={thread.preview} />
                      <MsgBubble
                        from="admin"
                        text="Thank you for reaching out! Let me check that for you."
                      />
                      <MsgBubble
                        from="parent"
                        text="Thank you, I appreciate the quick response."
                      />
                    </div>
                  </div>
                  <div className="bg-white border-t border-zinc-100 p-3 flex gap-2 shrink-0">
                    <input
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a reply…"
                      className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 body-font text-sm outline-none text-zinc-700 placeholder-zinc-400 focus:border-zinc-400"
                    />
                    <button className="shrink-0 w-10 h-10 rounded-xl bg-[#427AB5] text-white flex items-center justify-center hover:bg-zinc-800 transition-colors">
                      <Send size={14} />
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Parent context panel */}
            {thread && (
              <div className="w-60 shrink-0 bg-white border-l border-zinc-200 flex flex-col overflow-y-auto">
                <div className="p-5 border-b border-zinc-100">
                  <div className="w-12 h-12 rounded-full bg-[#427AB5] flex items-center justify-center body-font text-sm font-bold text-white mx-auto">
                    {initials(thread.name)}
                  </div>
                  <p className="atlas-font text-sm font-black text-[#1A1020] text-center mt-3">
                    {thread.name}
                  </p>
                  <p className="body-font text-xs text-zinc-400 text-center mt-0.5">
                    {thread.role}
                  </p>
                </div>
                <div className="p-4 space-y-4">
                  <div>
                    <p className="body-font text-[10px] text-zinc-400 uppercase tracking-wider mb-2">
                      Child's Class
                    </p>
                    <span className="inline-flex items-center gap-1 body-font text-xs font-semibold text-[#1A1020] bg-zinc-100 px-2.5 py-1 rounded-lg">
                      <Users size={11} /> {thread.child}
                    </span>
                  </div>
                  <div>
                    <p className="body-font text-[10px] text-zinc-400 uppercase tracking-wider mb-2">
                      Activity
                    </p>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 body-font text-xs text-zinc-600">
                        <Clock size={11} className="text-zinc-400 shrink-0" />
                        Last active {thread.time}
                      </div>
                      <div className="flex items-center gap-2 body-font text-xs text-zinc-600">
                        <Bell size={11} className="text-zinc-400 shrink-0" />
                        Notifications on
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="body-font text-[10px] text-zinc-400 uppercase tracking-wider mb-2">
                      Recent Posts Seen
                    </p>
                    <div className="space-y-1.5">
                      {POSTS.slice(0, 3).map((p) => {
                        const cfg = TYPE_CONFIG[p.type];
                        return (
                          <div key={p.id} className="flex items-center gap-2">
                            <span
                              className={cn(
                                "w-1.5 h-1.5 rounded-full shrink-0",
                                cfg.barColor,
                              )}
                            />
                            <p className="body-font text-[10px] text-zinc-500 truncate">
                              {p.title}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* MOMENTS */}
        {nav === "moments" &&
          (() => {
            const activeMoment = selectedMomentId
              ? MOMENTS.find((m) => m.id === selectedMomentId)
              : null;

            /* ── Detail view ── */
            if (activeMoment) {
              return (
                <div className="flex-1 flex flex-col overflow-hidden">
                  {/* Detail header */}
                  <div className="bg-white border-b border-zinc-100 px-6 py-3.5 flex items-center justify-between shrink-0">
                    <button
                      onClick={() => setSelectedMomentId(null)}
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
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto">
                    {/* Cover */}
                    <div
                      className={`h-64 bg-linear-to-br ${activeMoment.gradient} relative shrink-0`}
                    >
                      <div className="absolute inset-0 bg-black/20" />
                      <div className="absolute inset-0 flex items-center justify-center opacity-15">
                        <Camera size={48} className="text-white" />
                      </div>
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
                            {activeMoment.photos.length + 1} photos
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Caption */}
                    <div className="px-6 py-5 bg-white border-b border-zinc-100">
                      <p className="body-font text-sm text-zinc-600 leading-relaxed">
                        {activeMoment.caption}
                      </p>
                    </div>

                    {/* Photo grid */}
                    <div className="px-6 py-5">
                      <p className="body-font text-[11px] font-bold text-zinc-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                        <Camera size={11} /> Photos ·{" "}
                        {activeMoment.photos.length + 1}
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {/* Cover thumbnail */}
                        <div
                          className={`aspect-square rounded-xl bg-linear-to-br ${activeMoment.gradient} relative overflow-hidden`}
                        >
                          <div className="absolute inset-0 bg-black/10" />
                          <div className="absolute inset-0 flex items-center justify-center opacity-20">
                            <Camera size={18} className="text-white" />
                          </div>
                          <div className="absolute bottom-1.5 left-1.5">
                            <span className="body-font text-[9px] font-bold bg-black/40 text-white px-1.5 py-0.5 rounded-full">
                              Cover
                            </span>
                          </div>
                        </div>
                        {/* Other photos */}
                        {activeMoment.photos.map((g, i) => (
                          <div
                            key={i}
                            className={`aspect-square rounded-xl bg-linear-to-br ${g} relative overflow-hidden cursor-pointer hover:opacity-90 transition-opacity`}
                          >
                            <div className="absolute inset-0 bg-black/10" />
                            <div className="absolute inset-0 flex items-center justify-center opacity-20">
                              <Camera size={18} className="text-white" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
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
                    {MOMENTS.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setSelectedMomentId(m.id)}
                        className="bg-white rounded-xl border border-zinc-200 overflow-hidden text-left hover:border-zinc-300 hover:shadow-sm transition-all group"
                      >
                        <div
                          className={`h-28 bg-linear-to-br ${m.gradient} relative`}
                        >
                          <div className="absolute inset-0 bg-black/10 group-hover:bg-black/5 transition-colors" />
                          <div className="absolute inset-0 flex items-center justify-center opacity-20">
                            <Camera size={20} className="text-white" />
                          </div>
                          <div className="absolute top-2 right-2 flex items-center gap-1">
                            <span className="body-font text-[9px] font-bold bg-black/30 backdrop-blur-sm text-white px-1.5 py-0.5 rounded-full">
                              {m.photos.length + 1} photos
                            </span>
                          </div>
                          <div className="absolute top-2 left-2">
                            <span className="body-font text-[9px] font-bold bg-black/30 backdrop-blur-sm text-white px-1.5 py-0.5 rounded-full">
                              {m.class}
                            </span>
                          </div>
                          <div className="absolute bottom-0 left-0 right-0 px-2.5 py-2 bg-linear-to-t from-black/60 to-transparent">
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

function ChatBackground() {
  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden"
      aria-hidden
    >
      {CHAT_BG_ICONS.map(({ Icon, top, left, size, deg }, i) => (
        <Icon
          key={i}
          size={size}
          style={{
            position: "absolute",
            top,
            left,
            transform: `rotate(${deg}deg)`,
            color: "#427AB5",
            opacity: 0.2,
          }}
        />
      ))}
    </div>
  );
}

function MsgBubble({ from, text }: { from: "admin" | "parent"; text: string }) {
  const isAdmin = from === "admin";
  return (
    <div className={cn("flex", isAdmin ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-xs px-4 py-2.5 rounded-2xl body-font text-sm leading-relaxed",
          isAdmin
            ? "bg-[#427AB5] text-white rounded-br-sm"
            : "bg-white border border-zinc-200 text-zinc-700 rounded-bl-sm",
        )}
      >
        {text}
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

function AnnouncementForm() {
  return (
    <div className="space-y-4">
      <FormField label="Title">
        <input
          placeholder="e.g. Term 3 Fee Payment Reminder"
          className={inputCls}
        />
      </FormField>
      <FormField label="Message">
        <textarea
          rows={6}
          placeholder="Write your announcement…"
          className={textareaCls}
        />
      </FormField>
      <FormField label="Audience">
        <AudienceSelect />
      </FormField>
      <PublishBar />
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

function EventForm() {
  return (
    <div className="space-y-4">
      {/* Banner upload area */}
      <div className="h-36 rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-zinc-300 hover:bg-zinc-100 transition-colors">
        <div className="w-10 h-10 rounded-full bg-zinc-200 flex items-center justify-center">
          <Camera size={18} className="text-zinc-400" />
        </div>
        <p className="body-font text-xs text-zinc-400">
          Upload event banner{" "}
          <span className="text-zinc-600 font-semibold">Browse</span>
        </p>
        <p className="body-font text-[10px] text-zinc-300">
          PNG, JPG up to 5 MB
        </p>
      </div>
      <FormField label="Event Title">
        <input placeholder="e.g. End of Term Sports Day" className={inputCls} />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Date">
          <input type="date" className={inputCls} />
        </FormField>
        <FormField label="Time">
          <input type="time" className={inputCls} />
        </FormField>
      </div>
      <FormField label="Location">
        <div className="relative">
          <MapPin
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
          />
          <input
            placeholder="e.g. School Grounds, Hall A"
            className={`${inputCls} pl-8`}
          />
        </div>
      </FormField>
      <FormField label="Details">
        <textarea
          rows={4}
          placeholder="Describe the event…"
          className={textareaCls}
        />
      </FormField>
      <FormField label="Audience">
        <AudienceSelect />
      </FormField>
      <PublishBar label="Publish Event" />
    </div>
  );
}

function MomentForm() {
  return (
    <div className="space-y-4">
      {/* Image upload area */}
      <div className="h-48 rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-zinc-300 hover:bg-zinc-100 transition-colors">
        <div className="w-12 h-12 rounded-full bg-zinc-200 flex items-center justify-center">
          <Camera size={20} className="text-zinc-400" />
        </div>
        <p className="body-font text-sm font-semibold text-zinc-500">
          Upload photos
        </p>
        <p className="body-font text-xs text-zinc-400">
          Drag & drop or{" "}
          <span className="text-zinc-700 font-semibold">Browse</span>
        </p>
        <p className="body-font text-[10px] text-zinc-300">
          Up to 10 images · PNG, JPG
        </p>
      </div>
      <FormField label="Caption">
        <textarea
          rows={3}
          placeholder="Share what happened…"
          className={textareaCls}
        />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Class">
          <select className={inputCls}>
            <option>P5 A</option>
            <option>P5 B</option>
            <option>S3 A</option>
            <option>S4 MCB</option>
          </select>
        </FormField>
        <FormField label="Teacher">
          <input placeholder="Your name" className={inputCls} />
        </FormField>
      </div>
      <PublishBar label="Share Moment" />
    </div>
  );
}
