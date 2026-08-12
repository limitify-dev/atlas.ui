import { api } from "./api";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ChatParticipant {
  id: string;
  name: string;
  avatar: string | null;
  role: string;
  userType: string;
  displayRole?: string;
  staff?: {
    staffRole: string;
    department: string;
  };
  parent?: {
    relationship: string;
    children: { student: { firstName: string; lastName: string } }[];
  };
}

export interface LastMessage {
  id: string;
  content: string;
  type: string;
  senderId: string;
  senderName: string;
  createdAt: string;
}

export interface Attachment {
  fileUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  type: "IMAGE" | "FILE" | "AUDIO" | "VIDEO";
  thumbnailUrl?: string;
  duration?: number;
}

export interface ReplyPreview {
  id: string;
  content: string;
  type: string;
  sender: { id: string; name: string };
}

export interface Conversation {
  id: string;
  type: "DIRECT" | "GROUP" | "CHANNEL";
  status: string;
  lastMessage: LastMessage | null;
  lastMessageAt: string | null;
  createdAt: string;
  unreadCount: number;
  isMuted: boolean;
  // DIRECT only
  participant?: ChatParticipant;
  // GROUP / CHANNEL only
  name?: string;
  description?: string;
  avatar?: string | null;
  isReadOnly?: boolean;
  sectionId?: string | null;
  memberCount?: number;
  members?: ChatParticipant[];
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  type: string;
  createdAt: string;
  isRead?: boolean;
  sender: { id: string; name: string; avatar: string | null };
  metadata?: Attachment | null;
  replyToId?: string | null;
  replyTo?: ReplyPreview | null;
}

export interface ConversationsPage {
  data: Conversation[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface MessagesPage {
  data: ChatMessage[];
  meta: { hasMore: boolean; nextCursor: string | null };
}

// ─── API helpers ─────────────────────────────────────────────────────────────

export async function getConversations(
  page = 1,
  limit = 30,
): Promise<ConversationsPage> {
  const res = await api.get<Conversation[]>("/chat/conversations", {
    page,
    limit,
  });
  const meta = res.meta as ConversationsPage["meta"] | undefined;
  return {
    data: res.data ?? [],
    meta: meta ?? { total: 0, page, limit, totalPages: 0 },
  };
}

export async function getMessages(
  conversationId: string,
  cursor?: string,
  limit = 50,
): Promise<MessagesPage> {
  const res = await api.get<ChatMessage[]>(
    `/chat/conversations/${conversationId}/messages`,
    { ...(cursor ? { cursor } : {}), limit },
  );
  const meta = res.meta as
    | { hasMore: boolean; nextCursor: string | null }
    | undefined;
  return {
    data: res.data ?? [],
    meta: meta ?? { hasMore: false, nextCursor: null },
  };
}

export async function startConversation(
  participantId: string,
): Promise<Conversation> {
  const res = await api.post<Conversation>("/chat/conversations", {
    participantId,
  });
  return res.data;
}

export async function sendMessageRest(
  conversationId: string,
  content: string,
  type = "TEXT",
  attachment?: Attachment,
  replyToId?: string,
): Promise<ChatMessage> {
  const res = await api.post<ChatMessage>(
    `/chat/conversations/${conversationId}/messages`,
    { content, type, attachment, replyToId },
  );
  return res.data;
}

export async function uploadAttachment(
  conversationId: string,
  file: File,
): Promise<Attachment> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await api.post<Attachment>(
    `/chat/conversations/${conversationId}/attachments`,
    formData,
  );
  return res.data;
}

export async function deleteMessage(
  conversationId: string,
  messageId: string,
): Promise<void> {
  await api.delete(
    `/chat/conversations/${conversationId}/messages/${messageId}`,
  );
}

export async function markRead(conversationId: string): Promise<void> {
  await api.patch(`/chat/conversations/${conversationId}/read`);
}

export async function getContacts(): Promise<ChatParticipant[]> {
  const res = await api.get<ChatParticipant[]>("/chat/contacts");
  return res.data ?? [];
}

export async function getUnreadCount(): Promise<number> {
  const res = await api.get<{ unreadCount: number }>(
    "/chat/unread-count",
    undefined,
    { cache: "no-store" },
  );
  return res.data?.unreadCount ?? 0;
}

export async function createSectionGroup(
  sectionId: string,
  name?: string,
): Promise<Conversation> {
  const res = await api.post<Conversation>("/chat/groups/section", {
    sectionId,
    ...(name ? { name } : {}),
  });
  return res.data;
}

export async function createGroup(dto: {
  name: string;
  description?: string;
  participantIds: string[];
  sectionId?: string;
}): Promise<Conversation> {
  const res = await api.post<Conversation>("/chat/groups", dto);
  return res.data;
}

// ─── Display helpers ─────────────────────────────────────────────────────────

export function conversationName(conv: Conversation, meId?: string): string {
  if (conv.type !== "DIRECT") return conv.name ?? "Group";
  return conv.participant?.name ?? "Unknown";
}

export function conversationAvatar(conv: Conversation): string | null {
  if (conv.type !== "DIRECT") return conv.avatar ?? null;
  return conv.participant?.avatar ?? null;
}

export function conversationSubtitle(conv: Conversation): string {
  if (conv.type === "CHANNEL") return "Broadcast channel";
  if (conv.type === "GROUP") return `${conv.memberCount ?? 0} members`;
  const p = conv.participant;
  if (!p) return "";
  const role = p.displayRole ?? p.role;
  if (p.parent?.children?.length) {
    const names = p.parent.children
      .slice(0, 2)
      .map((c) => c.student.firstName)
      .join(", ");
    return `${role} · ${names}`;
  }
  return role;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const QUOTE_PREVIEW_LABELS: Record<string, string> = {
  IMAGE: "📷 Photo",
  FILE: "📄 Document",
  AUDIO: "🎤 Voice message",
  VIDEO: "🎥 Video",
};

export function quotePreviewText(
  msg?: { content?: string | null; type?: string | null } | null,
): string {
  if (!msg) return "Message";
  if (msg.content && msg.content.trim()) return msg.content;
  return (msg.type && QUOTE_PREVIEW_LABELS[msg.type]) || "Message";
}
