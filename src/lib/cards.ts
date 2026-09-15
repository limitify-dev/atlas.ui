/**
 * Card management client — physical student / teacher scan cards used by the
 * campus check-in gates. Lives under the admin "Tools" section and is only
 * available when the tenant has the Attendance module enabled.
 *
 * Backend: `/cards` (NestJS CardsController). Assignment is a PATCH that sets
 * `studentId` or `teacherId` (mutually exclusive; server enforces card-type ↔
 * owner-type match and one-card-per-owner).
 */

import { api } from "./api";

export type CardType = "STUDENT" | "TEACHER" | "STAFF" | "VISITOR";
export type CardStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "RESTRICTED"
  | "BANNED"
  | "LOST"
  | "DAMAGED";

export interface Card {
  id: string;
  cardNumber: string;
  cardType: CardType;
  status: CardStatus;
  issuedDate: string;
  expiryDate: string | null;
  lastUsedAt: string | null;
  notes: string | null;
  studentId: string | null;
  teacherId: string | null;
  student?: {
    firstName: string;
    lastName: string;
    rollNumber?: string | null;
  } | null;
  teacher?: { firstName: string; lastName: string } | null;
}

export interface CardStatistics {
  totalCards: number;
  activeCards: number;
  unassignedCards: number;
  lostOrDamagedCards: number;
  newCardsThisWeek: number;
}

export async function getCards(params?: {
  search?: string;
  unassigned?: boolean;
}): Promise<Card[]> {
  const res = await api.get<Card[]>(
    "/cards",
    {
      search: params?.search || undefined,
      unassigned: params?.unassigned ? "true" : undefined,
    },
    { skipClientCache: true },
  );
  return Array.isArray(res.data) ? res.data : [];
}

export async function getCardStatistics(): Promise<CardStatistics> {
  const res = await api.get<CardStatistics>("/cards/statistics", undefined, {
    skipClientCache: true,
  });
  return res.data;
}

export async function createCard(body: {
  cardNumber: string;
  cardType: CardType;
  notes?: string;
}): Promise<Card> {
  const res = await api.post<Card>("/cards", body);
  return res.data;
}

export async function updateCard(
  id: string,
  body: {
    status?: CardStatus;
    studentId?: string | null;
    teacherId?: string | null;
    notes?: string;
  },
): Promise<Card> {
  const res = await api.patch<Card>(`/cards/${id}`, body);
  return res.data;
}

export async function deleteCard(id: string): Promise<void> {
  await api.delete(`/cards/${id}`);
}

export async function bulkActivateCards(cardIds: string[]): Promise<unknown> {
  const res = await api.post("/cards/bulk-activate", { cardIds });
  return res.data;
}

/* ─── display helpers ─────────────────────────────────────────────────────── */

export const CARD_STATUS_META: Record<
  CardStatus,
  { label: string; tone: string }
> = {
  ACTIVE: { label: "Active", tone: "bg-emerald-50 text-emerald-700" },
  INACTIVE: { label: "Inactive", tone: "bg-zinc-100 text-zinc-500" },
  RESTRICTED: { label: "Restricted", tone: "bg-amber-50 text-amber-700" },
  BANNED: { label: "Banned", tone: "bg-rose-50 text-rose-700" },
  LOST: { label: "Lost", tone: "bg-rose-50 text-rose-700" },
  DAMAGED: { label: "Damaged", tone: "bg-orange-50 text-orange-700" },
};

export function cardOwnerName(card: Card): string | null {
  if (card.student)
    return `${card.student.firstName} ${card.student.lastName}`.trim();
  if (card.teacher)
    return `${card.teacher.firstName} ${card.teacher.lastName}`.trim();
  return null;
}
