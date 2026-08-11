"use client";

import { useEffect, useState } from "react";
import { UserCheck, Clock, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { api } from "@/lib/api";

interface Approval {
  id: string;
  tenantId: string;
  userId: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  requestedAt: string;
  reviewedAt?: string;
  notes?: string;
  user: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    role: string;
    status: string;
    createdAt: string;
  };
  tenant: { id: string; name: string; slug: string };
  reviewer?: { id: string; name: string };
}

const STATUS_CONFIG = {
  PENDING: {
    label: "Pending",
    bg: "bg-amber-50",
    text: "text-amber-700",
    icon: Clock,
  },
  APPROVED: {
    label: "Approved",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    icon: CheckCircle2,
  },
  REJECTED: {
    label: "Rejected",
    bg: "bg-rose-50",
    text: "text-rose-700",
    icon: XCircle,
  },
};

function StatusBadge({ status }: { status: keyof typeof STATUS_CONFIG }) {
  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${cfg.bg} ${cfg.text}`}
    >
      <Icon size={9} strokeWidth={2.5} />
      {cfg.label}
    </span>
  );
}

const FILTERS = ["ALL", "PENDING", "APPROVED", "REJECTED"] as const;
type Filter = (typeof FILTERS)[number];

export default function StudioApprovalsPage() {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [filter, setFilter] = useState<Filter>("PENDING");
  const [actionId, setActionId] = useState<string | null>(null);

  const load = () => {
    setIsLoading(true);
    setLoadError(false);
    api
      .get<Approval[]>("/studio/approvals")
      .then((r) => setApprovals(Array.isArray(r.data) ? r.data : []))
      .catch(() => setLoadError(true))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const filtered =
    filter === "ALL" ? approvals : approvals.filter((a) => a.status === filter);

  const counts = FILTERS.reduce(
    (acc, f) => {
      acc[f] =
        f === "ALL"
          ? approvals.length
          : approvals.filter((a) => a.status === f).length;
      return acc;
    },
    {} as Record<Filter, number>,
  );

  async function handleReview(
    id: string,
    status: "APPROVED" | "REJECTED",
    notes?: string,
  ) {
    setActionId(id);
    try {
      await api.patch(`/studio/approvals/${id}`, { status, notes });
      load();
    } catch {
      alert("Failed to update this approval. Please try again.");
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div>
        <h1 className="atlas-font text-xl font-black text-[#1A1020] tracking-tight">
          Account Approvals
        </h1>
        <p className="body-font text-sm text-zinc-400 mt-0.5">
          Review and activate incoming admin account requests.
        </p>
      </div>

      {/* Pending alert */}
      {counts.PENDING > 0 && (
        <div className="flex items-center gap-3 rounded-xl bg-amber-50 border border-amber-100 px-4 py-3">
          <Clock size={14} className="text-amber-600 shrink-0" />
          <p className="body-font text-xs text-amber-700 font-medium">
            {counts.PENDING} approval{counts.PENDING !== 1 ? "s" : ""} pending
            review
          </p>
        </div>
      )}

      {/* Filter pills */}
      <div className="flex gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-full body-font text-xs font-medium transition-all ${
              filter === f
                ? "bg-[#0F0A18] text-white"
                : "bg-white border border-zinc-200 text-zinc-500 hover:bg-zinc-50"
            }`}
          >
            {f === "ALL" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()}
            <span className="ml-1 opacity-50">{counts[f]}</span>
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-zinc-100 rounded-xl overflow-hidden">
        {isLoading ? (
          <p className="py-10 text-center body-font text-sm text-zinc-400">
            Loading…
          </p>
        ) : loadError ? (
          <div className="py-14 text-center">
            <AlertTriangle size={28} className="mx-auto text-rose-200 mb-3" />
            <p className="body-font text-sm text-rose-500">
              Couldn't load approvals. Try refreshing.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 text-center">
            <UserCheck size={28} className="mx-auto text-zinc-200 mb-3" />
            <p className="body-font text-sm text-zinc-400">
              No approvals in this category.
            </p>
          </div>
        ) : (
          <table className="w-full body-font text-sm text-left">
            <thead>
              <tr className="border-b border-zinc-100">
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">
                  Admin
                </th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">
                  Tenant
                </th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">
                  Role
                </th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">
                  Requested
                </th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">
                  Status
                </th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr
                  key={a.id}
                  className="border-t border-zinc-50 hover:bg-zinc-50/50 transition-colors"
                >
                  <td className="px-4 py-3">
                    <p className="text-xs font-semibold text-[#1A1020]">
                      {a.user?.name ?? "—"}
                    </p>
                    <p className="text-[10px] text-zinc-400 mt-0.5">
                      {a.user?.email ?? a.user?.phone ?? "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-xs text-zinc-600">
                      {a.tenant?.name ?? "—"}
                    </p>
                    <p className="text-[10px] text-zinc-400 font-mono mt-0.5">
                      {a.tenant?.slug}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-500">
                    {a.user?.role ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-[11px] text-zinc-400">
                    {new Date(a.requestedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={a.status} />
                  </td>
                  <td className="px-4 py-3">
                    {a.status === "PENDING" && (
                      <div className="flex items-center gap-2">
                        <button
                          disabled={actionId === a.id}
                          onClick={() => handleReview(a.id, "APPROVED")}
                          className="body-font text-[11px] font-semibold text-emerald-600 hover:underline disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <span className="text-zinc-200">·</span>
                        <button
                          disabled={actionId === a.id}
                          onClick={() => {
                            const reason = prompt(
                              "Reason for rejection (optional):",
                            );
                            handleReview(a.id, "REJECTED", reason ?? undefined);
                          }}
                          className="body-font text-[11px] font-semibold text-rose-500 hover:underline disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                    {a.status !== "PENDING" && a.reviewer && (
                      <p className="text-[10px] text-zinc-400">
                        by {a.reviewer.name}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
