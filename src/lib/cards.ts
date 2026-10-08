/**
 * Card management client — physical student / teacher scan cards used by the
 * campus check-in gates. Full CUD is Studio-only (super-admin, operated
 * per-tenant); tenant admins/staff keep read-only access (list/statistics/
 * template) for their own status view.
 *
 * Backend: `/cards` for tenant-relative reads, `/studio/tenants/:id/cards`
 * for Studio's full access — pass `studioTenantId` to target the latter.
 */

import { api, studioScopedPath } from "./api";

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

export async function getCards(
  params?: { search?: string; unassigned?: boolean },
  studioTenantId?: string,
): Promise<Card[]> {
  const res = await api.get<Card[]>(
    studioScopedPath("/cards", studioTenantId),
    {
      search: params?.search || undefined,
      unassigned: params?.unassigned ? "true" : undefined,
    },
    { skipClientCache: true },
  );
  return Array.isArray(res.data) ? res.data : [];
}

export async function getCardStatistics(studioTenantId?: string): Promise<CardStatistics> {
  const res = await api.get<CardStatistics>(
    studioScopedPath("/cards/statistics", studioTenantId),
    undefined,
    { skipClientCache: true },
  );
  return res.data;
}

export async function createCard(
  body: { cardNumber: string; cardType: CardType; notes?: string },
  studioTenantId?: string,
): Promise<Card> {
  const res = await api.post<Card>(studioScopedPath("/cards", studioTenantId), body);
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
  studioTenantId?: string,
): Promise<Card> {
  const res = await api.patch<Card>(studioScopedPath(`/cards/${id}`, studioTenantId), body);
  return res.data;
}

export async function deleteCard(id: string, studioTenantId?: string): Promise<void> {
  await api.delete(studioScopedPath(`/cards/${id}`, studioTenantId));
}

export async function bulkActivateCards(
  cardIds: string[],
  studioTenantId?: string,
): Promise<unknown> {
  const res = await api.post(studioScopedPath("/cards/bulk-activate", studioTenantId), {
    cardIds,
  });
  return res.data;
}

/** A Studio-designed card template, as needed to render a read-only preview. */
export interface CardTemplateDesign {
  id: string;
  name: string;
  cardType: CardType;
  widthMm: number;
  heightMm: number;
  design: { front?: unknown; back?: unknown } | null;
}

/**
 * The tenant's active card design for e-Registration's live preview — the
 * tenant's own default template for this cardType, or the platform default
 * if the tenant hasn't set one. Returns null if neither exists yet.
 */
export async function getActiveCardTemplate(
  cardType: CardType = "STUDENT",
  studioTenantId?: string,
): Promise<CardTemplateDesign | null> {
  const res = await api.get<CardTemplateDesign | null>(
    studioScopedPath("/cards/template", studioTenantId),
    { cardType },
    { skipClientCache: true },
  );
  return res.data ?? null;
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
