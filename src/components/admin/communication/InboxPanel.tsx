"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import {
  Search,
  Send,
  Users,
  MessageCircle,
  ArrowLeft,
  Plus,
  Check,
  CheckCheck,
  Hash,
  X,
  MoreVertical,
  Phone,
  Video,
  GraduationCap,
  ChevronRight,
  BookOpen,
  Pencil,
  Calculator,
  FlaskConical,
  Globe,
  BookMarked,
  Ruler,
  Microscope,
  PenLine,
  Trophy,
  Atom,
  Compass,
  Paperclip,
  Image as ImageIcon,
  File as FileIcon,
  Reply,
  Trash2,
  Loader2,
  ImageOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  type Conversation,
  type ChatMessage,
  type ChatParticipant,
  type Attachment,
  getConversations,
  getMessages,
  startConversation,
  sendMessageRest,
  uploadAttachment,
  deleteMessage,
  markRead,
  getContacts,
  createSectionGroup,
  conversationName,
  conversationAvatar,
  conversationSubtitle,
  formatFileSize,
  quotePreviewText,
} from "@/lib/chat";
import { getSections, type Section } from "@/lib/academics-config";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function initials(name: string) {
  const parts = name.trim().split(" ");
  return parts.length >= 2
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : name.slice(0, 2).toUpperCase();
}

function msgTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays === 0)
    return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7)
    return d.toLocaleDateString("en-US", { weekday: "short" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function isToday(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  return d.toDateString() === now.toDateString();
}

function groupByDate(messages: ChatMessage[]) {
  const groups: { label: string; msgs: ChatMessage[] }[] = [];
  let lastLabel = "";
  for (const m of messages) {
    const d = new Date(m.createdAt);
    const label = isToday(m.createdAt)
      ? "Today"
      : d.toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
        });
    if (label !== lastLabel) {
      groups.push({ label, msgs: [] });
      lastLabel = label;
    }
    groups[groups.length - 1].msgs.push(m);
  }
  return groups;
}

// ─── Avatar ──────────────────────────────────────────────────────────────────

function Avatar({
  src,
  name,
  size = 8,
  online,
}: {
  src?: string | null;
  name: string;
  size?: number;
  online?: boolean;
}) {
  const dim = `h-${size} w-${size}`;
  return (
    <div className={`relative shrink-0 ${dim}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          className={`${dim} rounded-full object-cover`}
        />
      ) : (
        <div
          className={`${dim} rounded-full bg-zinc-200 flex items-center justify-center body-font text-[10px] font-bold text-zinc-600`}
        >
          {initials(name)}
        </div>
      )}
      {online !== undefined && (
        <span
          className={cn(
            "absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white",
            online ? "bg-emerald-500" : "bg-zinc-300",
          )}
        />
      )}
    </div>
  );
}

// ─── Message Bubble ──────────────────────────────────────────────────────────

function Bubble({
  msg,
  isMe,
  isFirst,
  isLast,
  canReply,
  canDelete,
  onReply,
  onDelete,
  onImageClick,
}: {
  msg: ChatMessage;
  isMe: boolean;
  isFirst: boolean; // first in a consecutive run from same sender
  isLast: boolean;  // last in a consecutive run from same sender
  canReply: boolean;
  canDelete: boolean;
  onReply: (msg: ChatMessage) => void;
  onDelete: (msg: ChatMessage) => void;
  onImageClick: (url: string) => void;
}) {
  const attachment = msg.metadata;
  const isImage = msg.type === "IMAGE" && !!attachment?.fileUrl;
  const isFileAttachment = !isImage && !!attachment?.fileUrl;
  // Optimistic attachment messages start out pointing at a local blob: URL
  // (not yet a real https:// upload) — while that's true, render a "sending" preview.
  const isPendingUpload = msg.id.startsWith("temp-") && !!attachment && !/^https?:\/\//.test(attachment.fileUrl);

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [imageLoadFailed, setImageLoadFailed] = useState(false);

  const replyQuote = msg.replyTo && (
    <div className={cn("flex gap-1.5 rounded-lg overflow-hidden mb-1.5", isMe ? "bg-white/15" : "bg-zinc-100")}>
      <div className={cn("w-0.75 shrink-0", isMe ? "bg-white" : "bg-[#2F5FA1]")} />
      <div className="py-1 pr-2 min-w-0">
        <p className={cn("text-[11px] font-semibold truncate", isMe ? "text-white" : "text-[#2F5FA1]")}>
          {msg.replyTo.sender?.name ?? "Message"}
        </p>
        <p className={cn("text-[11px] truncate", isMe ? "text-white/75" : "text-zinc-500")}>
          {quotePreviewText(msg.replyTo)}
        </p>
      </div>
    </div>
  );

  return (
    <div className={cn("group flex gap-2 items-start", isMe ? "flex-row-reverse" : "flex-row", !isLast && "mb-0.5")}>
      {/* Avatar: shown only on first bubble of a run, spacer otherwise */}
      {!isMe && (
        isFirst
          ? <Avatar src={msg.sender.avatar} name={msg.sender.name} size={6} />
          : <div className="w-6 shrink-0" />
      )}

      {/* Hover actions — reply / delete (no swipe/long-press on desktop) */}
      <div
        onMouseLeave={() => setConfirmingDelete(false)}
        className={cn(
          "flex items-center gap-0.5 self-center opacity-0 group-hover:opacity-100 transition-opacity",
          isMe ? "flex-row-reverse" : "flex-row",
        )}
      >
        {canReply && !confirmingDelete && (
          <button
            onClick={() => onReply(msg)}
            title="Reply"
            className="h-6 w-6 rounded-full hover:bg-zinc-200/70 flex items-center justify-center text-zinc-400 hover:text-zinc-600 transition-colors"
          >
            <Reply size={13} />
          </button>
        )}
        {canDelete && (
          confirmingDelete ? (
            <>
              <button
                onClick={() => onDelete(msg)}
                title="Confirm delete"
                className="h-6 w-6 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center text-white transition-colors"
              >
                <Check size={13} />
              </button>
              <button
                onClick={() => setConfirmingDelete(false)}
                title="Cancel"
                className="h-6 w-6 rounded-full hover:bg-zinc-200/70 flex items-center justify-center text-zinc-400 hover:text-zinc-600 transition-colors"
              >
                <X size={13} />
              </button>
            </>
          ) : (
            <button
              onClick={() => setConfirmingDelete(true)}
              title="Delete"
              className="h-6 w-6 rounded-full hover:bg-red-50 flex items-center justify-center text-zinc-400 hover:text-red-500 transition-colors"
            >
              <Trash2 size={13} />
            </button>
          )
        )}
      </div>

      <div className={cn("max-w-[72%] flex flex-col", isMe ? "items-end" : "items-start")}>
        {isFirst && !isMe && (
          <span className="body-font text-[10px] font-semibold text-zinc-500 mb-0.5 ml-1">
            {msg.sender.name}
          </span>
        )}
        <div
          className={cn(
            "body-font text-sm leading-relaxed shadow-sm transition-all duration-300 animate-in fade-in slide-in-from-bottom-2",
            isImage ? "overflow-hidden" : "px-3.5 py-2",
            isMe
              ? "bg-gradient-to-br from-[#2F5FA1] to-[#1C427B] text-white shadow-[#2F5FA1]/20"
              : "backdrop-blur-md bg-white/90 text-zinc-800 border border-white/50",
            isMe
              ? `rounded-l-2xl ${isFirst ? "rounded-tr-sm" : "rounded-tr-md"} ${isLast ? "rounded-br-2xl" : "rounded-br-md"}`
              : `rounded-r-2xl ${isFirst ? "rounded-tl-sm" : "rounded-tl-md"} ${isLast ? "rounded-bl-2xl" : "rounded-bl-md"}`,
          )}
        >
          {isImage && imageLoadFailed ? (
            <>
              <div className="w-60 py-5 px-4 flex flex-col items-center justify-center">
                <ImageOff size={22} className={isMe ? "text-white/80" : "text-zinc-400"} />
                <p className={cn("mt-1.5 text-[12px] font-medium text-center", isMe ? "text-white" : "text-zinc-700")}>
                  Photo failed to load
                </p>
                {!isMe && (
                  <p className="mt-0.5 text-[11px] text-center text-zinc-400">
                    Ask {msg.sender.name} to send it again
                  </p>
                )}
              </div>
              {isLast && (
                <div className={cn("flex items-center gap-1 px-3.5 pb-2", isMe ? "flex-row-reverse" : "flex-row")}>
                  <span className={cn("body-font text-[9px]", isMe ? "text-white/70" : "text-zinc-400")}>
                    {msgTime(msg.createdAt)}
                  </span>
                  {isMe && (
                    msg.isRead
                      ? <CheckCheck size={10} className="text-[#93C5FD]" />
                      : <Check size={10} className="text-white/70" />
                  )}
                </div>
              )}
            </>
          ) : isImage ? (
            <button
              type="button"
              onClick={() => !isPendingUpload && attachment && onImageClick(attachment.fileUrl)}
              className="relative block"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={attachment!.fileUrl}
                alt={attachment!.fileName || "Photo"}
                className="max-w-60 max-h-60 object-cover block"
                onError={() => setImageLoadFailed(true)}
              />
              {isPendingUpload ? (
                <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                  <Loader2 size={18} className="text-white animate-spin" />
                </div>
              ) : (
                <div className="absolute right-1.5 bottom-1.5 flex items-center gap-1 bg-black/45 rounded-full px-1.5 py-0.5">
                  <span className="text-[9px] text-white">{msgTime(msg.createdAt)}</span>
                  {isMe && (
                    msg.isRead
                      ? <CheckCheck size={10} className="text-[#93C5FD]" />
                      : <Check size={10} className="text-white" />
                  )}
                </div>
              )}
            </button>
          ) : (
            <>
              {replyQuote}
              {isFileAttachment ? (
                <a
                  href={isPendingUpload ? undefined : attachment!.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => isPendingUpload && e.preventDefault()}
                  className="flex items-center gap-2"
                >
                  <div
                    className={cn(
                      "h-8 w-8 rounded-lg flex items-center justify-center shrink-0",
                      isMe ? "bg-white/15" : "bg-zinc-100",
                    )}
                  >
                    {isPendingUpload
                      ? <Loader2 size={15} className={cn("animate-spin", isMe ? "text-white" : "text-zinc-500")} />
                      : <FileIcon size={15} className={isMe ? "text-white" : "text-zinc-500"} />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold truncate max-w-40">
                      {attachment?.fileName || "Document"}
                    </p>
                    <p className={cn("text-[11px]", isMe ? "text-white/70" : "text-zinc-500")}>
                      {isPendingUpload ? "Uploading…" : formatFileSize(attachment?.fileSize)}
                    </p>
                  </div>
                </a>
              ) : (
                msg.content
              )}
            </>
          )}
        </div>
        {/* Timestamp + read receipt: only on last bubble of a run (image has its own overlay) */}
        {isLast && !isImage && (
          <div className={cn("flex items-center gap-1 mt-0.5", isMe ? "flex-row-reverse" : "flex-row")}>
            <span className="body-font text-[9px] text-zinc-400">{msgTime(msg.createdAt)}</span>
            {isMe && (
              msg.isRead
                ? <CheckCheck size={10} className="text-[#2F5FA1]" />
                : <Check size={10} className="text-zinc-400" />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── New Conversation Panel (WhatsApp-style) ────────────────────────────────

const ROLE_FILTERS = [
  { key: "ALL", label: "All" },
  { key: "TEACHER", label: "Teachers" },
  { key: "PARENT", label: "Parents" },
  { key: "STAFF", label: "Staff" },
  { key: "ADMIN", label: "Admins" },
] as const;

type RoleFilter = (typeof ROLE_FILTERS)[number]["key"];

function roleColor(role: string) {
  switch (role) {
    case "TEACHER": return "bg-blue-50 text-blue-600";
    case "PARENT": return "bg-purple-50 text-purple-600";
    case "ADMIN": return "bg-rose-50 text-rose-600";
    case "STAFF": return "bg-amber-50 text-amber-700";
    default: return "bg-zinc-100 text-zinc-500";
  }
}

function contactSubtitle(c: ChatParticipant): string {
  if (c.staff?.department) return c.staff.department;
  if (c.staff?.staffRole) return c.staff.staffRole;
  if (c.parent?.children?.length) {
    const names = c.parent.children
      .slice(0, 2)
      .map((ch) => ch.student.firstName)
      .join(", ");
    return `Parent · ${names}`;
  }
  return c.displayRole ?? c.role;
}

function NewConvoPanel({
  onClose,
  onStart,
}: {
  onClose: () => void;
  onStart: (conv: Conversation) => void;
}) {
  const [contacts, setContacts] = useState<ChatParticipant[]>([]);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getContacts()
      .then(setContacts)
      .catch(() => {})
      .finally(() => setLoading(false));
    setTimeout(() => inputRef.current?.focus(), 80);
  }, []);

  const q = query.toLowerCase();
  const filtered = contacts.filter((c) => {
    if (roleFilter !== "ALL" && c.role !== roleFilter) return false;
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      (c.staff?.department ?? "").toLowerCase().includes(q) ||
      (c.staff?.staffRole ?? "").toLowerCase().includes(q) ||
      (c.displayRole ?? c.role).toLowerCase().includes(q) ||
      (c.parent?.children ?? []).some((ch) =>
        `${ch.student.firstName} ${ch.student.lastName}`.toLowerCase().includes(q),
      )
    );
  });

  // Group alphabetically by first letter
  const groups: { letter: string; items: ChatParticipant[] }[] = [];
  const sorted = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  for (const c of sorted) {
    const letter = c.name[0]?.toUpperCase() ?? "#";
    const last = groups[groups.length - 1];
    if (!last || last.letter !== letter) groups.push({ letter, items: [c] });
    else last.items.push(c);
  }

  const handleStart = async (contact: ChatParticipant) => {
    if (starting) return;
    setStarting(contact.id);
    try {
      const conv = await startConversation(contact.id);
      onStart(conv);
    } catch {
      setStarting(null);
    }
  };

  return (
    <div className="w-72 shrink-0 bg-white border-r border-zinc-100 flex flex-col z-20">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-zinc-100">
        <div className="flex items-center gap-2 mb-3">
          <button
            onClick={onClose}
            className="h-7 w-7 rounded-xl hover:bg-zinc-100 flex items-center justify-center text-zinc-500 hover:text-zinc-800 transition-colors"
          >
            <ArrowLeft size={15} />
          </button>
          <p className="atlas-font text-base font-black text-[#2F5FA1]">
            New message
          </p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            size={12}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
          />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, department, role…"
            className="w-full rounded-xl border border-zinc-100 bg-zinc-50 pl-8 pr-3 py-2 body-font text-xs outline-none text-zinc-700 placeholder-zinc-400 focus:border-zinc-300"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
            >
              <X size={11} />
            </button>
          )}
        </div>

        {/* Role filter chips */}
        <div className="flex gap-1.5 mt-2.5 flex-wrap">
          {ROLE_FILTERS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setRoleFilter(key)}
              className={cn(
                "px-2.5 py-1 rounded-full body-font text-[10px] font-semibold transition-colors",
                roleFilter === key
                  ? "bg-[#2F5FA1] text-white"
                  : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Contact list */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-32 gap-2">
            <div className="h-5 w-5 rounded-full border-2 border-zinc-200 border-t-zinc-600 animate-spin" />
            <p className="body-font text-xs text-zinc-400">Loading contacts…</p>
          </div>
        ) : groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 gap-1.5 text-zinc-400">
            <Search size={18} className="text-zinc-200" />
            <p className="body-font text-xs">No contacts match</p>
          </div>
        ) : (
          groups.map(({ letter, items }) => (
            <div key={letter}>
              {/* Letter header */}
              <div className="px-4 py-1.5 bg-zinc-50 border-y border-zinc-100">
                <span className="body-font text-[10px] font-bold text-zinc-400">
                  {letter}
                </span>
              </div>

              {items.map((c) => (
                <button
                  key={c.id}
                  onClick={() => handleStart(c)}
                  disabled={!!starting}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-zinc-50 transition-colors disabled:opacity-60 group"
                >
                  <Avatar src={c.avatar} name={c.name} size={9} />
                  <div className="flex-1 min-w-0 text-left">
                    <p className="body-font text-sm font-semibold text-zinc-800 truncate">
                      {c.name}
                    </p>
                    <p className="body-font text-[11px] text-zinc-400 truncate">
                      {contactSubtitle(c)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 body-font text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wide",
                      roleColor(c.role),
                    )}
                  >
                    {starting === c.id ? "…" : c.role === "SUPER_ADMIN" ? "Admin" : c.role.charAt(0) + c.role.slice(1).toLowerCase()}
                  </span>
                </button>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ─── New Group Panel ─────────────────────────────────────────────────────────

function NewGroupPanel({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (conv: Conversation) => void;
}) {
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSections()
      .then(setSections)
      .catch(() => setError("Could not load classes"))
      .finally(() => setLoading(false));
  }, []);

  // Full display code: grade.code + section.name, e.g. "S1A"
  const sectionCode = (s: Section) =>
    `${s.grade?.code ?? ""}${s.name}`;

  const filtered = sections.filter((s) => {
    const code = sectionCode(s);
    const year = s.promotion?.entryYear ?? "";
    const gradeName = s.grade?.name ?? "";
    return `${code} ${year} ${gradeName}`.toLowerCase().includes(query.toLowerCase());
  });

  // Sort alphabetically: grade code (S1, S2, ...) then section name (A, B, C)
  const sorted = [...filtered].sort((a, b) => {
    const gc = (a.grade?.code ?? "").localeCompare(b.grade?.code ?? "");
    if (gc !== 0) return gc;
    return a.name.localeCompare(b.name);
  });

  // Build grade groups keyed by grade.id to avoid string comparison fragility
  const gradeMap = new Map<string, { label: string; items: Section[] }>();
  const gradeOrder: string[] = [];
  for (const s of sorted) {
    const gid = s.grade?.id ?? "other";
    if (!gradeMap.has(gid)) {
      gradeMap.set(gid, { label: s.grade?.name ?? "Other", items: [] });
      gradeOrder.push(gid);
    }
    gradeMap.get(gid)!.items.push(s);
  }
  const byGrade = gradeOrder.map((gid) => gradeMap.get(gid)!);

  const handleCreate = async (section: Section) => {
    if (creating) return;
    setCreating(section.id);
    setError(null);
    try {
      const code = sectionCode(section);
      const year = section.promotion?.entryYear ? ` ${section.promotion.entryYear}` : "";
      const groupName = `${code}${year} Parents`;
      const conv = await createSectionGroup(section.id, groupName);
      onCreated(conv);
    } catch (e: any) {
      setError(e?.message ?? "Failed to create group");
      setCreating(null);
    }
  };

  return (
    <div className="w-72 shrink-0 bg-white border-r border-zinc-100 flex flex-col z-20">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-zinc-100">
        <div className="flex items-center gap-2 mb-3">
          <button
            onClick={onClose}
            className="h-7 w-7 rounded-xl hover:bg-zinc-100 flex items-center justify-center text-zinc-500 hover:text-zinc-800 transition-colors"
          >
            <ArrowLeft size={15} />
          </button>
          <div>
            <p className="atlas-font text-base font-black text-[#2F5FA1]">New Group</p>
            <p className="body-font text-[10px] text-zinc-400">Parents + class teacher per class</p>
          </div>
        </div>

        <div className="relative">
          <Search
            size={12}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
          />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search class or grade…"
            className="w-full rounded-xl border border-zinc-100 bg-zinc-50 pl-8 pr-3 py-2 body-font text-xs outline-none text-zinc-700 placeholder-zinc-400 focus:border-zinc-300"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
            >
              <X size={11} />
            </button>
          )}
        </div>
      </div>

      {/* Info banner */}
      <div className="mx-3 mt-3 rounded-xl bg-[#E8F0FE] px-3 py-2.5 flex items-start gap-2">
        <Users size={13} className="text-[#2F5FA1] mt-0.5 shrink-0" />
        <p className="body-font text-[11px] text-[#2F5FA1] leading-relaxed">
          Selecting a class creates a group with all parents of enrolled students and the class teacher.
        </p>
      </div>

      {error && (
        <p className="mx-3 mt-2 body-font text-[11px] text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">
          {error}
        </p>
      )}

      {/* Section list */}
      <div className="flex-1 overflow-y-auto mt-2">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-32 gap-2">
            <div className="h-5 w-5 rounded-full border-2 border-zinc-200 border-t-zinc-600 animate-spin" />
            <p className="body-font text-xs text-zinc-400">Loading classes…</p>
          </div>
        ) : byGrade.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 gap-1.5 text-zinc-400">
            <GraduationCap size={20} className="text-zinc-200" />
            <p className="body-font text-xs">No classes found</p>
          </div>
        ) : (
          byGrade.map(({ label: gradeLabel, items }) => (
            <div key={gradeLabel}>
              {/* Grade header */}
              <div className="px-4 py-1.5 bg-zinc-50 border-y border-zinc-100 flex items-center gap-1.5">
                <GraduationCap size={11} className="text-zinc-400" />
                <span className="body-font text-[10px] font-bold text-zinc-400 uppercase tracking-wide">
                  {gradeLabel}
                </span>
              </div>

              {items.map((s) => {
                const isCreating = creating === s.id;
                const code = sectionCode(s);
                return (
                  <button
                    key={s.id}
                    onClick={() => handleCreate(s)}
                    disabled={!!creating}
                    className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-zinc-50 transition-colors disabled:opacity-60 group"
                  >
                    <div className="h-9 w-9 rounded-xl bg-[#E8F0FE] flex items-center justify-center shrink-0">
                      <Users size={15} className="text-[#2F5FA1]" />
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <p className="body-font text-sm font-semibold text-zinc-800 truncate">
                        {code}{s.promotion?.entryYear ? ` ${s.promotion.entryYear}` : ""} Parents
                      </p>
                      <p className="body-font text-[11px] text-zinc-400">
                        {gradeLabel}{s.combination ? ` · ${s.combination.name}` : ""} · class group
                      </p>
                    </div>
                    {isCreating ? (
                      <div className="h-4 w-4 rounded-full border-2 border-zinc-200 border-t-zinc-600 animate-spin shrink-0" />
                    ) : (
                      <ChevronRight
                        size={14}
                        className="text-zinc-300 group-hover:text-zinc-500 transition-colors shrink-0"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ─── Typing indicator ───────────────────────────────────────────────────────

function TypingDots() {
  return (
    <div className="flex items-end gap-2">
      <div className="h-6 w-6 rounded-full bg-zinc-200 shrink-0" />
      <div className="bg-white border border-zinc-100 shadow-sm rounded-2xl rounded-tl-sm px-3 py-2 flex items-center gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-zinc-400 animate-bounce"
            style={{ animationDelay: `${i * 120}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Chat Background ─────────────────────────────────────────────────────────

const CHAT_BG_ICONS: { Icon: React.ElementType; top: string; left: string; size: number; deg: number }[] = [
  { Icon: BookOpen,     top: "3%",  left: "6%",  size: 13, deg: -12 },
  { Icon: Pencil,       top: "7%",  left: "39%", size: 11, deg: 20  },
  { Icon: GraduationCap,top: "4%",  left: "73%", size: 14, deg: -5  },
  { Icon: Calculator,   top: "14%", left: "19%", size: 12, deg: 8   },
  { Icon: FlaskConical, top: "11%", left: "56%", size: 11, deg: -18 },
  { Icon: Globe,        top: "18%", left: "86%", size: 13, deg: 5   },
  { Icon: BookMarked,   top: "27%", left: "8%",  size: 12, deg: 15  },
  { Icon: Ruler,        top: "24%", left: "43%", size: 11, deg: -30 },
  { Icon: Microscope,   top: "30%", left: "69%", size: 12, deg: 10  },
  { Icon: PenLine,      top: "38%", left: "26%", size: 11, deg: -8  },
  { Icon: Trophy,       top: "35%", left: "79%", size: 12, deg: 5   },
  { Icon: Atom,         top: "45%", left: "13%", size: 13, deg: 20  },
  { Icon: Compass,      top: "43%", left: "51%", size: 11, deg: -15 },
  { Icon: BookOpen,     top: "48%", left: "88%", size: 12, deg: 30  },
  { Icon: Calculator,   top: "55%", left: "31%", size: 12, deg: -5  },
  { Icon: GraduationCap,top: "58%", left: "66%", size: 14, deg: 8   },
  { Icon: FlaskConical, top: "65%", left: "6%",  size: 11, deg: -20 },
  { Icon: Globe,        top: "63%", left: "46%", size: 12, deg: 12  },
  { Icon: Ruler,        top: "69%", left: "81%", size: 11, deg: -10 },
  { Icon: BookMarked,   top: "75%", left: "21%", size: 12, deg: 5   },
  { Icon: PenLine,      top: "73%", left: "59%", size: 11, deg: -25 },
  { Icon: Atom,         top: "81%", left: "36%", size: 12, deg: 15  },
  { Icon: Trophy,       top: "79%", left: "91%", size: 11, deg: -8  },
  { Icon: Microscope,   top: "88%", left: "14%", size: 13, deg: 10  },
  { Icon: Pencil,       top: "85%", left: "71%", size: 11, deg: -18 },
  { Icon: Compass,      top: "93%", left: "49%", size: 12, deg: 22  },
  { Icon: BookOpen,     top: "95%", left: "26%", size: 11, deg: -3  },
  { Icon: Calculator,   top: "91%", left: "83%", size: 13, deg: 7   },
];

function ChatBg() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {CHAT_BG_ICONS.map(({ Icon, top, left, size, deg }, i) => (
        <Icon
          key={i}
          size={size}
          style={{ top, left, transform: `rotate(${deg}deg)` }}
          className="absolute text-zinc-300 opacity-60"
        />
      ))}
    </div>
  );
}

// ─── Conversation List Item ──────────────────────────────────────────────────

function ConvItem({
  conv,
  selected,
  meId,
  onlineIds,
  onClick,
}: {
  conv: Conversation;
  selected: boolean;
  meId: string;
  onlineIds: Set<string>;
  onClick: () => void;
}) {
  const name = conversationName(conv, meId);
  const avatar = conversationAvatar(conv);
  const subtitle = conversationSubtitle(conv);
  const isOnline =
    conv.type === "DIRECT" && conv.participant
      ? onlineIds.has(conv.participant.id)
      : false;
  const isGroup = conv.type !== "DIRECT";
  const isChannel = conv.type === "CHANNEL";

  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full text-left px-3 py-3 rounded-xl transition-colors",
        selected ? "bg-[#2F5FA1]" : "hover:bg-zinc-50",
      )}
    >
      <div className="flex items-start gap-2.5">
        {/* Avatar */}
        <div className="relative shrink-0">
          {isGroup ? (
            <div
              className={cn(
                "h-9 w-9 rounded-xl flex items-center justify-center",
                isChannel
                  ? "bg-amber-100"
                  : "bg-[#E8F0FE]",
              )}
            >
              {isChannel ? (
                <Hash size={14} className="text-amber-600" />
              ) : (
                <Users size={14} className="text-[#2F5FA1]" />
              )}
            </div>
          ) : avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <div className="relative h-9 w-9">
              <img
                src={avatar}
                alt={name}
                className="h-9 w-9 rounded-full object-cover"
              />
              <span
                className={cn(
                  "absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2",
                  selected ? "border-[#2F5FA1]" : "border-white",
                  isOnline ? "bg-emerald-500" : "bg-zinc-300",
                )}
              />
            </div>
          ) : (
            <div className="relative h-9 w-9">
              <div
                className={cn(
                  "h-9 w-9 rounded-full flex items-center justify-center body-font text-[11px] font-bold",
                  selected ? "bg-white/15 text-white" : "bg-zinc-100 text-zinc-600",
                )}
              >
                {initials(name)}
              </div>
              <span
                className={cn(
                  "absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2",
                  selected ? "border-[#2F5FA1]" : "border-white",
                  isOnline ? "bg-emerald-500" : "bg-zinc-300",
                )}
              />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <p
              className={cn(
                "body-font text-xs font-semibold truncate",
                selected ? "text-white" : "text-[#2F5FA1]",
              )}
            >
              {name}
            </p>
            {conv.lastMessage && (
              <span
                className={cn(
                  "body-font text-[9px] shrink-0",
                  selected ? "text-zinc-400" : "text-zinc-400",
                )}
              >
                {msgTime(conv.lastMessage.createdAt)}
              </span>
            )}
          </div>
          <p
            className={cn(
              "body-font text-[10px] mt-0.5",
              selected ? "text-zinc-400" : "text-zinc-400",
            )}
          >
            {subtitle}
          </p>
          {conv.lastMessage && (
            <p
              className={cn(
                "body-font text-[10px] mt-0.5 truncate",
                selected ? "text-zinc-400" : "text-zinc-500",
                conv.unreadCount > 0 && !selected ? "font-semibold text-zinc-700" : "",
              )}
            >
              {conv.lastMessage.senderName === "You"
                ? `You: ${conv.lastMessage.content}`
                : conv.type !== "DIRECT"
                  ? `${conv.lastMessage.senderName}: ${conv.lastMessage.content}`
                  : conv.lastMessage.content}
            </p>
          )}
        </div>

        {conv.unreadCount > 0 && !selected && (
          <span className="shrink-0 min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-[#2F5FA1] text-white body-font text-[9px] font-bold flex items-center justify-center">
            {conv.unreadCount > 99 ? "99+" : conv.unreadCount}
          </span>
        )}
      </div>
    </button>
  );
}

// ─── Main InboxPanel ─────────────────────────────────────────────────────────

interface InboxPanelProps {
  meId: string;
  token: string | null;
  socketUrl: string;
  meRole?: string;
}

export default function InboxPanel({ meId, token, socketUrl, meRole }: InboxPanelProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [hasMoreMsgs, setHasMoreMsgs] = useState(false);
  const [msgCursor, setMsgCursor] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [onlineIds, setOnlineIds] = useState<Set<string>>(new Set());
  const [typingConvIds, setTypingConvIds] = useState<Set<string>>(new Set());
  const [convSearch, setConvSearch] = useState("");
  const [showNewConvo, setShowNewConvo] = useState(false);
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [filter, setFilter] = useState<"all" | "direct" | "groups">("all");
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeouts = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const selectedConv = conversations.find((c) => c.id === selectedId) ?? null;
  const canDeleteMessage = useCallback(
    (msg: ChatMessage) =>
      msg.senderId === meId ||
      (selectedConv?.type !== "DIRECT" && meRole === "ADMIN"),
    [meId, meRole, selectedConv],
  );

  // ── Load conversations ────────────────────────────────────────────
  const loadConversations = useCallback(async () => {
    setLoadingConvs(true);
    try {
      const res = await getConversations(1, 50);
      setConversations(res.data ?? []);
    } catch (err) {
      console.error("[InboxPanel] Failed to load conversations:", err);
    } finally {
      setLoadingConvs(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // ── WebSocket connection ──────────────────────────────────────────
  useEffect(() => {
    if (!token) return;

    const socket = io(`${socketUrl}/chat`, {
      transports: ["websocket", "polling"],
      auth: { token },
    });

    socketRef.current = socket;

    socket.on("presence_snapshot", ({ onlineUserIds }: { onlineUserIds: string[] }) => {
      setOnlineIds(new Set(onlineUserIds));
    });

    socket.on("user_presence", ({ userId, isOnline }: { userId: string; isOnline: boolean }) => {
      setOnlineIds((prev) => {
        const next = new Set(prev);
        isOnline ? next.add(userId) : next.delete(userId);
        return next;
      });
    });

    socket.on("new_message", (msg: ChatMessage) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        // Replace the matching optimistic bubble (if this is our own echoed
        // message) instead of leaving it to be removed separately — avoids
        // a flash where the just-sent message briefly disappears.
        const tempIdx = prev.findIndex((m) => {
          if (!m.id.startsWith("temp-") || m.senderId !== msg.senderId) return false;
          if (msg.type !== "TEXT") {
            return !!m.metadata?.fileUrl && m.metadata.fileUrl === msg.metadata?.fileUrl;
          }
          return m.content === msg.content;
        });
        if (tempIdx !== -1) {
          const next = [...prev];
          next[tempIdx] = msg;
          return next;
        }
        return [...prev, msg];
      });
      // Update conversation last message
      setConversations((prev) =>
        prev.map((c) =>
          c.id === msg.conversationId
            ? {
                ...c,
                lastMessage: {
                  id: msg.id,
                  content: msg.content,
                  type: msg.type,
                  senderId: msg.senderId,
                  senderName: msg.sender.name,
                  createdAt: msg.createdAt,
                },
                lastMessageAt: msg.createdAt,
                unreadCount:
                  msg.senderId !== meId && msg.conversationId !== selectedId
                    ? c.unreadCount + 1
                    : c.unreadCount,
              }
            : c,
        ).sort((a, b) =>
          new Date(b.lastMessageAt ?? b.createdAt).getTime() -
          new Date(a.lastMessageAt ?? a.createdAt).getTime(),
        ),
      );
    });

    socket.on("conversation_updated", ({ conversationId, lastMessage }: any) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId ? { ...c, lastMessage, lastMessageAt: lastMessage.createdAt } : c,
        ).sort((a, b) =>
          new Date(b.lastMessageAt ?? b.createdAt).getTime() -
          new Date(a.lastMessageAt ?? a.createdAt).getTime(),
        ),
      );
    });

    socket.on("user_typing", ({ conversationId, userId }: { conversationId: string; userId: string }) => {
      if (userId === meId) return;
      setTypingConvIds((prev) => new Set([...prev, conversationId]));
      const key = `${conversationId}:${userId}`;
      const existing = typingTimeouts.current.get(key);
      if (existing) clearTimeout(existing);
      const t = setTimeout(() => {
        setTypingConvIds((prev) => {
          const next = new Set(prev);
          next.delete(conversationId);
          return next;
        });
        typingTimeouts.current.delete(key);
      }, 3000);
      typingTimeouts.current.set(key, t);
    });

    socket.on("messages_read", ({ conversationId, userId }: any) => {
      if (userId !== meId) {
        // The other person read our messages
        setMessages((prev) =>
          prev.map((m) => (m.conversationId === conversationId && m.senderId === meId ? { ...m, isRead: true } : m)),
        );
      }
    });

    socket.on("message_deleted", ({ messageId }: { conversationId: string; messageId: string }) => {
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, socketUrl, meId, selectedId]);

  // ── Load messages on conversation select ─────────────────────────
  useEffect(() => {
    if (!selectedId) return;
    setMessages([]);
    setMsgCursor(null);
    setHasMoreMsgs(false);
    setLoadingMsgs(true);

    socketRef.current?.emit("join_conversation", { conversationId: selectedId });
    markRead(selectedId).catch(() => {});

    getMessages(selectedId)
      .then((res) => {
        setMessages(res.data ?? []);
        setHasMoreMsgs(res.meta?.hasMore ?? false);
        setMsgCursor(res.meta?.nextCursor ?? null);
        setConversations((prev) =>
          prev.map((c) => (c.id === selectedId ? { ...c, unreadCount: 0 } : c)),
        );
      })
      .catch((err) => {
        console.error("[InboxPanel] Failed to load messages:", err);
        setMessages([]);
      })
      .finally(() => setLoadingMsgs(false));
  }, [selectedId]);

  // ── Auto-scroll to bottom ─────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Load older messages ───────────────────────────────────────────
  async function loadMoreMessages() {
    if (!selectedId || !msgCursor || !hasMoreMsgs) return;
    const res = await getMessages(selectedId, msgCursor);
    setMessages((prev) => [...(res.data ?? []), ...prev]);
    setHasMoreMsgs(res.meta.hasMore);
    setMsgCursor(res.meta.nextCursor);
  }

  // ── Send message ──────────────────────────────────────────────────
  async function sendMsg() {
    if (!draft.trim() || !selectedId || sending) return;
    const content = draft.trim();
    const replyToId = replyingTo?.id;
    const replyToSnippet = replyingTo
      ? {
          id: replyingTo.id,
          content: replyingTo.content,
          type: replyingTo.type,
          sender: { id: replyingTo.senderId, name: replyingTo.sender?.name ?? "" },
        }
      : null;
    setDraft("");
    setReplyingTo(null);
    setSending(true);

    // Optimistic — stays until `new_message` echoes it back (see the
    // dedup-by-content match above), so it never flashes away and returns.
    const tempId = `temp-${Date.now()}`;
    const optimistic: ChatMessage = {
      id: tempId,
      conversationId: selectedId,
      senderId: meId,
      content,
      type: "TEXT",
      createdAt: new Date().toISOString(),
      sender: { id: meId, name: "You", avatar: null },
      replyToId,
      replyTo: replyToSnippet,
    };
    setMessages((prev) => [...prev, optimistic]);

    try {
      if (socketRef.current?.connected) {
        socketRef.current.emit("send_message", {
          conversationId: selectedId,
          content,
          replyToId,
        });
      } else {
        const sent = await sendMessageRest(selectedId, content, "TEXT", undefined, replyToId);
        setMessages((prev) => prev.map((m) => (m.id === tempId ? sent : m)));
      }
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
    } finally {
      setSending(false);
    }
  }

  // ── Send attachment ───────────────────────────────────────────────
  async function sendAttachment(file: File, guessedType: "IMAGE" | "FILE") {
    if (!selectedId) return;
    setUploadError(null);

    const replyToId = replyingTo?.id;
    const replyToSnippet = replyingTo
      ? {
          id: replyingTo.id,
          content: replyingTo.content,
          type: replyingTo.type,
          sender: { id: replyingTo.senderId, name: replyingTo.sender?.name ?? "" },
        }
      : null;
    setReplyingTo(null);

    // Show the picked file immediately via a local blob URL so the bubble
    // reads as "sending" (WhatsApp-style), before the upload completes.
    const localUrl = URL.createObjectURL(file);
    const tempId = `temp-${Date.now()}`;
    const optimistic: ChatMessage = {
      id: tempId,
      conversationId: selectedId,
      senderId: meId,
      content: "",
      type: guessedType,
      createdAt: new Date().toISOString(),
      sender: { id: meId, name: "You", avatar: null },
      metadata: { fileUrl: localUrl, fileName: file.name, fileSize: file.size, mimeType: file.type, type: guessedType },
      replyToId,
      replyTo: replyToSnippet,
    };
    setMessages((prev) => [...prev, optimistic]);

    try {
      const attachment: Attachment = await uploadAttachment(selectedId, file);
      URL.revokeObjectURL(localUrl);

      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, type: attachment.type, metadata: attachment } : m)),
      );

      if (socketRef.current?.connected) {
        socketRef.current.emit("send_message", {
          conversationId: selectedId,
          content: "",
          type: attachment.type,
          attachment,
          replyToId,
        });
      } else {
        const sent = await sendMessageRest(selectedId, "", attachment.type, attachment, replyToId);
        setMessages((prev) => prev.map((m) => (m.id === tempId ? sent : m)));
      }
    } catch (err) {
      URL.revokeObjectURL(localUrl);
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setUploadError(err instanceof Error ? err.message : "Could not send the attachment.");
    }
  }

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>, guessedType: "IMAGE" | "FILE") {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) sendAttachment(file, guessedType);
  }

  function handleReply(msg: ChatMessage) {
    setReplyingTo(msg);
    inputRef.current?.focus();
  }

  async function handleDeleteMessage(msg: ChatMessage) {
    if (!selectedId) return;
    if (socketRef.current?.connected) {
      socketRef.current.emit("delete_message", { conversationId: selectedId, messageId: msg.id });
    } else {
      try {
        await deleteMessage(selectedId, msg.id);
        setMessages((prev) => prev.filter((m) => m.id !== msg.id));
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : "Could not delete the message.");
      }
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMsg();
    }
  }

  function handleDraftChange(e: React.ChangeEvent<HTMLInputElement>) {
    setDraft(e.target.value);
    if (selectedId && socketRef.current?.connected) {
      socketRef.current.emit("typing", { conversationId: selectedId });
    }
  }

  // ── Filtered conversations ────────────────────────────────────────
  const filtered = conversations.filter((c) => {
    if (filter === "direct" && c.type !== "DIRECT") return false;
    if (filter === "groups" && c.type === "DIRECT") return false;
    const name = conversationName(c, meId);
    return name.toLowerCase().includes(convSearch.toLowerCase());
  });

  const totalUnread = conversations.reduce((s, c) => s + c.unreadCount, 0);

  // ── Message groups ────────────────────────────────────────────────
  const messageGroups = groupByDate(messages);

  return (
    <div className="flex-1 flex overflow-hidden relative">
      {/* ── New conversation panel ── */}
      {showNewConvo ? (
        <NewConvoPanel
          onClose={() => setShowNewConvo(false)}
          onStart={(conv) => {
            setShowNewConvo(false);
            setConversations((prev) => {
              const exists = prev.find((c) => c.id === conv.id);
              if (exists) return prev;
              return [conv, ...prev];
            });
            setSelectedId(conv.id);
          }}
        />
      ) : null}

      {/* ── New group panel ── */}
      {showNewGroup ? (
        <NewGroupPanel
          onClose={() => setShowNewGroup(false)}
          onCreated={(conv) => {
            setShowNewGroup(false);
            setConversations((prev) => {
              const exists = prev.find((c) => c.id === conv.id);
              if (exists) return prev;
              return [conv, ...prev];
            });
            setSelectedId(conv.id);
          }}
        />
      ) : null}

      {/* ── Conversation sidebar ── */}
      <div className={cn("w-72 shrink-0 bg-white border-r border-zinc-100 flex flex-col", (showNewConvo || showNewGroup) ? "hidden" : "")}>
        {/* Header */}
        <div className="px-4 pt-4 pb-3 border-b border-zinc-100">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <p className="atlas-font text-base font-black text-[#2F5FA1]">Inbox</p>
              {totalUnread > 0 && (
                <span className="h-5 min-w-[1.25rem] px-1 rounded-full bg-[#2F5FA1] text-white body-font text-[9px] font-bold flex items-center justify-center">
                  {totalUnread > 99 ? "99+" : totalUnread}
                </span>
              )}
            </div>
            {/* Action buttons */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => { setShowNewGroup(true); setShowNewConvo(false); }}
                title="New class group"
                className="h-7 w-7 rounded-xl bg-[#E8F0FE] hover:bg-blue-100 flex items-center justify-center transition-colors"
              >
                <Users size={13} className="text-[#2F5FA1]" />
              </button>
              <button
                onClick={() => { setShowNewConvo(true); setShowNewGroup(false); }}
                title="New message"
                className="h-7 w-7 rounded-xl bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center transition-colors"
              >
                <Plus size={13} className="text-zinc-600" />
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search
              size={12}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
            />
            <input
              value={convSearch}
              onChange={(e) => setConvSearch(e.target.value)}
              placeholder="Search conversations…"
              className="w-full rounded-xl border border-zinc-100 bg-zinc-50 pl-8 pr-3 py-1.5 body-font text-xs outline-none text-zinc-700 placeholder-zinc-400 focus:border-zinc-300"
            />
          </div>

          {/* Filter tabs */}
          <div className="flex mt-2.5 gap-1">
            {(["all", "direct", "groups"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  "flex-1 rounded-lg py-1 body-font text-[10px] font-semibold capitalize transition-colors",
                  filter === f
                    ? "bg-[#2F5FA1] text-white"
                    : "text-zinc-500 hover:bg-zinc-50",
                )}
              >
                {f === "all" ? "All" : f === "direct" ? "Direct" : "Groups"}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
          {loadingConvs ? (
            <div className="flex flex-col items-center justify-center h-32 gap-2">
              <div className="h-6 w-6 rounded-full border-2 border-zinc-200 border-t-zinc-600 animate-spin" />
              <p className="body-font text-xs text-zinc-400">Loading…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 gap-2 text-zinc-400">
              <MessageCircle size={20} className="text-zinc-200" />
              <p className="body-font text-xs">
                {convSearch ? "No matches" : "No conversations yet"}
              </p>
              {!convSearch && (
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowNewConvo(true)}
                    className="body-font text-xs font-semibold text-[#2F5FA1] hover:underline"
                  >
                    Message someone
                  </button>
                  <span className="text-zinc-300 text-xs">·</span>
                  <button
                    onClick={() => setShowNewGroup(true)}
                    className="body-font text-xs font-semibold text-[#2F5FA1] hover:underline"
                  >
                    Create group
                  </button>
                </div>
              )}
            </div>
          ) : (
            filtered.map((c) => (
              <ConvItem
                key={c.id}
                conv={c}
                selected={c.id === selectedId}
                meId={meId}
                onlineIds={onlineIds}
                onClick={() => setSelectedId(c.id)}
              />
            ))
          )}
        </div>
      </div>

      {/* ── Chat area ── */}
      {selectedConv ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-white border-b border-zinc-100 px-5 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <button
                className="md:hidden text-zinc-400 hover:text-zinc-600"
                onClick={() => setSelectedId(null)}
              >
                <ArrowLeft size={16} />
              </button>
              {selectedConv.type === "DIRECT" ? (
                <>
                  <Avatar
                    src={conversationAvatar(selectedConv)}
                    name={conversationName(selectedConv, meId)}
                    size={9}
                    online={
                      selectedConv.participant
                        ? onlineIds.has(selectedConv.participant.id)
                        : false
                    }
                  />
                  <div>
                    <p className="body-font text-sm font-semibold text-[#2F5FA1]">
                      {conversationName(selectedConv, meId)}
                    </p>
                    <p className="body-font text-[10px] text-zinc-400">
                      {selectedConv.participant &&
                      onlineIds.has(selectedConv.participant.id)
                        ? "Online"
                        : conversationSubtitle(selectedConv)}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div
                    className={cn(
                      "h-9 w-9 rounded-xl flex items-center justify-center shrink-0",
                      selectedConv.type === "CHANNEL"
                        ? "bg-amber-100"
                        : "bg-[#E8F0FE]",
                    )}
                  >
                    {selectedConv.type === "CHANNEL" ? (
                      <Hash size={16} className="text-amber-600" />
                    ) : (
                      <Users size={16} className="text-[#2F5FA1]" />
                    )}
                  </div>
                  <div>
                    <p className="body-font text-sm font-semibold text-[#2F5FA1]">
                      {selectedConv.name}
                    </p>
                    <p className="body-font text-[10px] text-zinc-400">
                      {selectedConv.memberCount} members
                      {selectedConv.isReadOnly ? " · Read only" : ""}
                    </p>
                  </div>
                </>
              )}
            </div>
            <div className="flex items-center gap-1">
              {selectedConv.type === "DIRECT" && (
                <>
                  <button className="h-8 w-8 rounded-xl hover:bg-zinc-100 flex items-center justify-center text-zinc-400 hover:text-zinc-700 transition-colors">
                    <Phone size={14} />
                  </button>
                  <button className="h-8 w-8 rounded-xl hover:bg-zinc-100 flex items-center justify-center text-zinc-400 hover:text-zinc-700 transition-colors">
                    <Video size={14} />
                  </button>
                </>
              )}
              <button className="h-8 w-8 rounded-xl hover:bg-zinc-100 flex items-center justify-center text-zinc-400 hover:text-zinc-700 transition-colors">
                <MoreVertical size={14} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 relative overflow-hidden bg-zinc-50">
            <ChatBg />
            <div className="absolute inset-0 overflow-y-auto px-5 py-4 space-y-3">
              {loadingMsgs ? (
                <div className="flex justify-center py-8">
                  <div className="h-5 w-5 rounded-full border-2 border-zinc-200 border-t-zinc-600 animate-spin" />
                </div>
              ) : (
                <>
                  {hasMoreMsgs && (
                    <div className="flex justify-center mb-2">
                      <button
                        onClick={loadMoreMessages}
                        className="body-font text-[11px] text-zinc-500 hover:text-zinc-700 bg-white border border-zinc-200 rounded-full px-3 py-1 shadow-sm"
                      >
                        Load older messages
                      </button>
                    </div>
                  )}

                  {messageGroups.map((group) => (
                    <div key={group.label} className="space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-px bg-zinc-200" />
                        <span className="body-font text-[10px] text-zinc-400 font-medium">
                          {group.label}
                        </span>
                        <div className="flex-1 h-px bg-zinc-200" />
                      </div>
                      {group.msgs.map((msg, idx) => {
                        const prev = group.msgs[idx - 1];
                        const next = group.msgs[idx + 1];
                        const isFirst = !prev || prev.senderId !== msg.senderId;
                        const isLast  = !next || next.senderId !== msg.senderId;
                        return (
                          <Bubble
                            key={msg.id}
                            msg={msg}
                            isMe={msg.senderId === meId}
                            isFirst={isFirst}
                            isLast={isLast}
                            canReply={!selectedConv.isReadOnly}
                            canDelete={canDeleteMessage(msg)}
                            onReply={handleReply}
                            onDelete={handleDeleteMessage}
                            onImageClick={setLightboxUrl}
                          />
                        );
                      })}
                    </div>
                  ))}

                  {typingConvIds.has(selectedId!) && <TypingDots />}
                </>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Input */}
          {selectedConv.isReadOnly ? (
            <div className="bg-white border-t border-zinc-100 px-5 py-3 flex items-center gap-2 shrink-0">
              <Hash size={13} className="text-amber-500" />
              <p className="body-font text-xs text-zinc-500">
                This channel is read-only. Only admins can post.
              </p>
            </div>
          ) : (
            <div className="bg-white/80 backdrop-blur-xl border-t border-zinc-100 shrink-0">
              {uploadError && (
                <div className="px-4 pt-2 flex items-center justify-between">
                  <p className="body-font text-[11px] text-red-500">{uploadError}</p>
                  <button onClick={() => setUploadError(null)} className="text-zinc-400 hover:text-zinc-600">
                    <X size={12} />
                  </button>
                </div>
              )}

              {replyingTo && (
                <div className="px-4 pt-2 flex items-center gap-2">
                  <div className="flex-1 flex gap-2 rounded-lg bg-zinc-50 border border-zinc-100 px-2.5 py-1.5 min-w-0">
                    <div className="w-0.75 shrink-0 rounded-full bg-[#2F5FA1]" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#2F5FA1] truncate">
                        {replyingTo.senderId === meId ? "You" : replyingTo.sender.name}
                      </p>
                      <p className="text-[11px] text-zinc-500 truncate">{quotePreviewText(replyingTo)}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setReplyingTo(null)}
                    className="h-6 w-6 rounded-full hover:bg-zinc-100 flex items-center justify-center text-zinc-400 hover:text-zinc-600 shrink-0"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}

              <div className="p-3 flex gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => handleFileSelected(e, "FILE")}
                />
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileSelected(e, "IMAGE")}
                />
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="h-10 w-10 rounded-full hover:bg-zinc-100 flex items-center justify-center text-zinc-400 hover:text-[#2F5FA1] transition-colors"
                    title="Attach file"
                  >
                    <Paperclip size={18} />
                  </button>
                  <button
                    onClick={() => imageInputRef.current?.click()}
                    className="h-10 w-10 rounded-full hover:bg-zinc-100 flex items-center justify-center text-zinc-400 hover:text-[#2F5FA1] transition-colors"
                    title="Attach photo"
                  >
                    <ImageIcon size={18} />
                  </button>
                </div>
                <input
                  ref={inputRef}
                  value={draft}
                  onChange={handleDraftChange}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    selectedConv.type === "DIRECT"
                      ? `Message ${conversationName(selectedConv, meId)}…`
                      : `Message ${selectedConv.name}…`
                  }
                  className="flex-1 rounded-full border border-zinc-200 bg-zinc-50/50 px-4 py-2.5 body-font text-sm outline-none text-zinc-700 placeholder-zinc-400 focus:border-[#2F5FA1]/30 focus:ring-4 focus:ring-[#2F5FA1]/10 transition-all"
                />
                <button
                  onClick={sendMsg}
                  disabled={!draft.trim() || sending}
                  className="shrink-0 h-10 w-10 rounded-full bg-[#2F5FA1] text-white flex items-center justify-center hover:bg-zinc-800 transition-colors disabled:opacity-40"
                >
                  <Send size={16} className="-ml-0.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Empty state */
        <div className="flex-1 flex flex-col items-center justify-center gap-3 bg-zinc-50 relative">
          <ChatBg />
          <div className="relative z-10 flex flex-col items-center gap-3">
            <div className="h-14 w-14 rounded-2xl bg-white border border-zinc-200 shadow-sm flex items-center justify-center">
              <MessageCircle size={24} className="text-zinc-300" />
            </div>
            <p className="atlas-font text-base font-black text-zinc-400">
              Select a conversation
            </p>
            <p className="body-font text-xs text-zinc-400">
              Or start something new
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowNewConvo(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2F5FA1] text-white px-4 py-2 body-font text-xs font-semibold hover:bg-zinc-800 transition-colors"
              >
                <Plus size={12} /> New message
              </button>
              <button
                onClick={() => setShowNewGroup(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#E8F0FE] text-[#2F5FA1] px-4 py-2 body-font text-xs font-semibold hover:bg-blue-100 transition-colors"
              >
                <Users size={12} /> Class group
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Image lightbox ── */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <X size={20} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt="Attachment preview"
            className="max-w-[90vw] max-h-[85vh] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
