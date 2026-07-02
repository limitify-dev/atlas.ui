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

export async function getConversations(page = 1, limit = 30): Promise<ConversationsPage> {
  const res = await api.get<Conversation[]>("/chat/conversations", { page, limit });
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
  const meta = res.meta as { hasMore: boolean; nextCursor: string | null } | undefined;
  return {
    data: res.data ?? [],
    meta: meta ?? { hasMore: false, nextCursor: null },
  };
}

export async function startConversation(participantId: string): Promise<Conversation> {
  const res = await api.post<Conversation>("/chat/conversations", { participantId });
  return res.data;
}

export async function sendMessageRest(
  conversationId: string,
  content: string,
): Promise<ChatMessage> {
  const res = await api.post<ChatMessage>(
    `/chat/conversations/${conversationId}/messages`,
    { content },
  );
  return res.data;
}

export async function markRead(conversationId: string): Promise<void> {
  await api.patch(`/chat/conversations/${conversationId}/read`);
}

export async function getContacts(): Promise<ChatParticipant[]> {
  const res = await api.get<ChatParticipant[]>("/chat/contacts");
  return res.data ?? [];
}

export async function getUnreadCount(): Promise<number> {
  const res = await api.get<{ unreadCount: number }>("/chat/unread-count");
  return res.data?.unreadCount ?? 0;
}

export async function createSectionGroup(sectionId: string, name?: string): Promise<Conversation> {
  const res = await api.post<Conversation>("/chat/groups/section", { sectionId, ...(name ? { name } : {}) });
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
