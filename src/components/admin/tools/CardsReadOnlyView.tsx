"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  IdCard,
  Sparkles,
  Users,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { TableSkeleton } from "@/components/ui/Skeletons";
import {
  CARD_STATUS_META,
  cardOwnerName,
  getCards,
  getCardStatistics,
  type Card,
  type CardStatistics,
  type CardType,
} from "@/lib/cards";

const TYPE_TONE: Record<CardType, string> = {
  STUDENT: "bg-[#EEF4FB] text-[#406AAF]",
  TEACHER: "bg-violet-50 text-violet-700",
  STAFF: "bg-amber-50 text-amber-700",
  VISITOR: "bg-zinc-100 text-zinc-500",
};

function titleCase(s: string) {
  return s.charAt(0) + s.slice(1).toLowerCase();
}

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Read-only view of a tenant's scan cards — status and ownership only.
 * Full register/assign/delete lives in Atlas Studio, operated by a
 * super-admin on behalf of the tenant.
 */
export default function CardsReadOnlyView() {
  const [cards, setCards] = useState<Card[]>([]);
  const [stats, setStats] = useState<CardStatistics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getCards(), getCardStatistics().catch(() => null)])
      .then(([c, s]) => {
        setCards(c);
        setStats(s);
      })
      .finally(() => setLoading(false));
  }, []);

  const kpis = [
    {
      label: "Total cards",
      value: stats?.totalCards,
      icon: <CreditCard size={15} />,
      tone: "bg-[#EEF4FB] text-[#406AAF]",
    },
    {
      label: "Active",
      value: stats?.activeCards,
      icon: <CheckCircle2 size={15} />,
      tone: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Unassigned",
      value: stats?.unassignedCards,
      icon: <Users size={15} />,
      tone: "bg-zinc-100 text-zinc-500",
    },
    {
      label: "Lost / damaged",
      value: stats?.lostOrDamagedCards,
      icon: <AlertTriangle size={15} />,
      tone: "bg-rose-50 text-rose-600",
    },
    {
      label: "New this week",
      value: stats?.newCardsThisWeek,
      icon: <Sparkles size={15} />,
      tone: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <div className="space-y-5 p-4 sm:p-6 lg:p-8">
      <AcademicsSectionHeader
        title="Card Management"
        subtitle="Read-only — the physical scan cards used at the campus check-in gates. Registration, assignment and deletion are managed by Atlas Studio."
        breadcrumbs={["Tools", "Cards"]}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-zinc-200/70 bg-white p-4">
            <div className="flex items-center justify-between">
              <p className="body-font text-xs font-medium text-zinc-400">{k.label}</p>
              <span className={`flex h-6 w-6 items-center justify-center rounded-lg ${k.tone}`}>
                {k.icon}
              </span>
            </div>
            <p className="atlas-font mt-1.5 text-2xl font-black text-[#1A1020]">
              {loading || k.value == null ? "—" : k.value}
            </p>
          </div>
        ))}
      </div>

      <SketchCard className="bg-white border border-zinc-200/70">
        {loading ? (
          <TableSkeleton columns={5} minWidth="640px" />
        ) : cards.length === 0 ? (
          <p className="body-font py-12 text-center text-sm text-zinc-400">
            No cards registered yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b border-zinc-100">
                  <th className="body-font w-11 py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Type
                  </th>
                  <th className="body-font py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Card Number
                  </th>
                  <th className="body-font py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Owner
                  </th>
                  <th className="body-font py-2 pr-3 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Status
                  </th>
                  <th className="body-font py-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                    Last Used
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {cards.map((card) => {
                  const owner = cardOwnerName(card);
                  return (
                    <tr key={card.id} className="transition-colors hover:bg-zinc-50/70">
                      <td className="py-2.5 pr-3">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-lg ${TYPE_TONE[card.cardType]}`}
                        >
                          <IdCard size={14} />
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <p className="body-font font-mono text-sm font-semibold text-[#1A1020]">
                          #{card.cardNumber}
                        </p>
                        <p className="body-font text-[10px] font-medium uppercase tracking-wide text-zinc-400">
                          {titleCase(card.cardType)}
                        </p>
                      </td>
                      <td className="body-font py-2.5 pr-3 text-sm text-zinc-700">
                        {owner ?? <span className="text-zinc-300">Unassigned</span>}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`inline-block rounded-full px-2 py-1 body-font text-[11px] font-semibold ${CARD_STATUS_META[card.status].tone}`}
                        >
                          {CARD_STATUS_META[card.status].label}
                        </span>
                      </td>
                      <td className="body-font py-2.5 text-xs text-zinc-400">
                        {fmtDate(card.lastUsedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SketchCard>
    </div>
  );
}
