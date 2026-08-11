"use client";

import { Fragment, useEffect, useState } from "react";
import {
  Inbox,
  Clock,
  PhoneCall,
  CheckCircle2,
  AlertTriangle,
  Mail,
  Phone,
} from "lucide-react";
import { api } from "@/lib/api";

interface OnboardingRequest {
  id: string;
  intent: "GET_STARTED" | "REQUEST_DEMO" | "ENROLL_NOW";
  fullName: string;
  email: string;
  phone: string;
  organization: string;
  role: string;
  schoolSize: string;
  preferredDate?: string;
  preferredTime?: string;
  goals: string;
  status: "NEW" | "CONTACTED" | "CLOSED";
  notes?: string;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: { id: string; name: string };
}

const STATUS_CONFIG = {
  NEW: { label: "New", bg: "bg-amber-50", text: "text-amber-700", icon: Clock },
  CONTACTED: {
    label: "Contacted",
    bg: "bg-sky-50",
    text: "text-sky-700",
    icon: PhoneCall,
  },
  CLOSED: {
    label: "Closed",
    bg: "bg-zinc-100",
    text: "text-zinc-500",
    icon: CheckCircle2,
  },
};

const INTENT_LABEL: Record<OnboardingRequest["intent"], string> = {
  GET_STARTED: "Get Started",
  REQUEST_DEMO: "Demo Request",
  ENROLL_NOW: "Enroll Now",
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

const FILTERS = ["ALL", "NEW", "CONTACTED", "CLOSED"] as const;
type Filter = (typeof FILTERS)[number];

export default function StudioOnboardingRequestsPage() {
  const [requests, setRequests] = useState<OnboardingRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [filter, setFilter] = useState<Filter>("NEW");
  const [actionId, setActionId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = () => {
    setIsLoading(true);
    setLoadError(false);
    api
      .get<OnboardingRequest[]>("/onboarding-requests")
      .then((r) => setRequests(Array.isArray(r.data) ? r.data : []))
      .catch(() => setLoadError(true))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const filtered =
    filter === "ALL" ? requests : requests.filter((r) => r.status === filter);

  const counts = FILTERS.reduce(
    (acc, f) => {
      acc[f] =
        f === "ALL"
          ? requests.length
          : requests.filter((r) => r.status === f).length;
      return acc;
    },
    {} as Record<Filter, number>,
  );

  async function handleUpdate(id: string, status: "CONTACTED" | "CLOSED") {
    setActionId(id);
    try {
      await api.patch(`/onboarding-requests/${id}`, { status });
      load();
    } catch {
      alert("Failed to update this request. Please try again.");
    } finally {
      setActionId(null);
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div>
        <h1 className="atlas-font text-xl font-black text-[#1A1020] tracking-tight">
          Onboarding Requests
        </h1>
        <p className="body-font text-sm text-zinc-400 mt-0.5">
          Prospective schools who submitted the get-started, demo, or
          enrollment form on the marketing site.
        </p>
      </div>

      {/* New alert */}
      {counts.NEW > 0 && (
        <div className="flex items-center gap-3 rounded-xl bg-amber-50 border border-amber-100 px-4 py-3">
          <Clock size={14} className="text-amber-600 shrink-0" />
          <p className="body-font text-xs text-amber-700 font-medium">
            {counts.NEW} new request{counts.NEW !== 1 ? "s" : ""} awaiting
            follow-up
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

      {/* List */}
      <div className="bg-white border border-zinc-100 rounded-xl overflow-hidden">
        {isLoading ? (
          <p className="py-10 text-center body-font text-sm text-zinc-400">
            Loading…
          </p>
        ) : loadError ? (
          <div className="py-14 text-center">
            <AlertTriangle size={28} className="mx-auto text-rose-200 mb-3" />
            <p className="body-font text-sm text-rose-500">
              Couldn't load onboarding requests. Try refreshing.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 text-center">
            <Inbox size={28} className="mx-auto text-zinc-200 mb-3" />
            <p className="body-font text-sm text-zinc-400">
              No requests in this category.
            </p>
          </div>
        ) : (
          <table className="w-full body-font text-sm text-left">
            <thead>
              <tr className="border-b border-zinc-100">
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">
                  Contact
                </th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">
                  Organization
                </th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">
                  Intent
                </th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">
                  Submitted
                </th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">
                  Status
                </th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <Fragment key={r.id}>
                  <tr
                    onClick={() =>
                      setExpandedId((cur) => (cur === r.id ? null : r.id))
                    }
                    className="border-t border-zinc-50 hover:bg-zinc-50/50 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3">
                      <p className="text-xs font-semibold text-[#1A1020]">
                        {r.fullName}
                      </p>
                      <p className="text-[10px] text-zinc-400 mt-0.5">
                        {r.role}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs text-zinc-600">{r.organization}</p>
                      <p className="text-[10px] text-zinc-400 mt-0.5">
                        {r.schoolSize}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500">
                      {INTENT_LABEL[r.intent]}
                    </td>
                    <td className="px-4 py-3 text-[11px] text-zinc-400">
                      {new Date(r.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div
                        className="flex items-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <a
                          href={`mailto:${r.email}`}
                          aria-label={`Email ${r.fullName}`}
                          className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-[#406AAF] transition-colors"
                        >
                          <Mail size={13} />
                        </a>
                        <a
                          href={`tel:${r.phone}`}
                          aria-label={`Call ${r.fullName}`}
                          className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-[#406AAF] transition-colors"
                        >
                          <Phone size={13} />
                        </a>
                        {r.status !== "CLOSED" && (
                          <>
                            <span className="text-zinc-200">·</span>
                            {r.status === "NEW" && (
                              <button
                                disabled={actionId === r.id}
                                onClick={() => handleUpdate(r.id, "CONTACTED")}
                                className="body-font text-[11px] font-semibold text-sky-600 hover:underline disabled:opacity-50"
                              >
                                Mark Contacted
                              </button>
                            )}
                            <button
                              disabled={actionId === r.id}
                              onClick={() => handleUpdate(r.id, "CLOSED")}
                              className="body-font text-[11px] font-semibold text-zinc-500 hover:underline disabled:opacity-50"
                            >
                              Close
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                  {expandedId === r.id && (
                    <tr className="border-t border-zinc-50 bg-zinc-50/40">
                      <td colSpan={6} className="px-4 py-3">
                        <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 body-font text-xs text-zinc-500 sm:grid-cols-4">
                          <p>
                            <span className="text-zinc-400">Email:</span>{" "}
                            {r.email}
                          </p>
                          <p>
                            <span className="text-zinc-400">Phone:</span>{" "}
                            {r.phone}
                          </p>
                          {r.preferredDate && (
                            <p>
                              <span className="text-zinc-400">
                                Preferred date:
                              </span>{" "}
                              {new Date(r.preferredDate).toLocaleDateString(
                                "en-US",
                                { month: "short", day: "numeric", year: "numeric" },
                              )}
                              {r.preferredTime ? ` · ${r.preferredTime}` : ""}
                            </p>
                          )}
                          {r.reviewedBy && (
                            <p>
                              <span className="text-zinc-400">
                                Reviewed by:
                              </span>{" "}
                              {r.reviewedBy.name}
                            </p>
                          )}
                        </div>
                        <p className="body-font text-xs text-zinc-600 mt-2 leading-relaxed">
                          {r.goals}
                        </p>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
