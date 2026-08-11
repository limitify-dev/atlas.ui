"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Cog, CreditCard, DollarSign, Mail, MessageSquareText, Save, Smartphone, Loader2 } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

interface TenantFinanceSettings {
  currency?: string;
  lateFeePercent?: number;
  graceDays?: number;
  smsEnabled?: boolean;
  emailEnabled?: boolean;
  reminderDaysBefore?: number;
}

const SETTINGS_DEFAULTS: Required<TenantFinanceSettings> = {
  currency: "USD",
  lateFeePercent: 0,
  graceDays: 7,
  smsEnabled: true,
  emailEnabled: true,
  reminderDaysBefore: 3,
};

export default function FinanceSettingsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const tenantId = user?.tenantId;

  const settingsQuery = useQuery({
    queryKey: ["tenant", tenantId, "settings"],
    queryFn: async () => {
      const res = await api.get<{ settings?: TenantFinanceSettings }>(`/tenants/${tenantId}`);
      return res.data?.settings ?? {};
    },
    enabled: !!tenantId,
  });

  // Unsaved edits the user has made this session, layered on top of the
  // fetched settings — avoids seeding local state from a query via an
  // effect (which fights the query's own loading/refetch lifecycle).
  const [draft, setDraft] = useState<Partial<Record<keyof TenantFinanceSettings, string | boolean>>>({});
  const effective = { ...SETTINGS_DEFAULTS, ...settingsQuery.data };
  const currency = String(draft.currency ?? effective.currency);
  const lateFeePercent = String(draft.lateFeePercent ?? effective.lateFeePercent);
  const graceDays = String(draft.graceDays ?? effective.graceDays);
  const smsEnabled = Boolean(draft.smsEnabled ?? effective.smsEnabled);
  const emailEnabled = Boolean(draft.emailEnabled ?? effective.emailEnabled);
  const reminderDaysBefore = String(draft.reminderDaysBefore ?? effective.reminderDaysBefore);

  function setField(field: keyof TenantFinanceSettings, value: string | boolean) {
    setDraft((prev) => ({ ...prev, [field]: value }));
  }

  const loading = settingsQuery.isLoading;
  const error =
    (settingsQuery.error instanceof Error ? "Failed to load settings: " + settingsQuery.error.message : null) ??
    (!tenantId && !loading ? "No tenant information available" : null);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!tenantId) throw new Error("No tenant information found");
      await api.patch(`/tenants/${tenantId}/settings`, {
        currency,
        lateFeePercent: Number(lateFeePercent),
        graceDays: Number(graceDays),
        smsEnabled,
        emailEnabled,
        reminderDaysBefore: Number(reminderDaysBefore),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tenant", tenantId, "settings"] });
      setDraft({});
    },
  });

  async function handleSave() {
    saveMutation.reset();
    await saveMutation.mutateAsync().catch(() => {});
  }

  const saving = saveMutation.isPending;
  const justSaved = saveMutation.isSuccess && !saveMutation.isPending;
  const saveError = saveMutation.error
    ? "Failed to save settings. Please try again."
    : null;
  const displayError = saveError ?? error;

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Finance Settings"
        subtitle="Configure fee collection rules, reminders, and default preferences."
        breadcrumbs={["Finance", "Settings"]}
        actions={
          <button
            onClick={handleSave}
            disabled={saving || loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            {justSaved ? "Saved" : saving ? "Saving..." : "Save Settings"}
          </button>
        }
      />

      {displayError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {displayError}
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 size={24} className="animate-spin text-zinc-400" />
        </div>
      )}

      {/* Currency & Fees */}
      <SketchCard className="border border-zinc-200/70 bg-white">
        <div className="flex items-center gap-2 mb-4">
          <span className="inline-flex items-center justify-center rounded-lg w-7 h-7 bg-[#EEF4FB] text-[#427AB5]">
            <DollarSign size={14} />
          </span>
          <p className="atlas-font text-base font-black text-[#1A1020]">Fee Collection</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="body-font text-xs text-zinc-500 block mb-1.5">Default Currency</label>
            <select value={currency} onChange={(e) => setField("currency", e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700">
              <option>RWF</option>
              <option>USD</option>
            </select>
          </div>
          <div>
            <label className="body-font text-xs text-zinc-500 block mb-1.5">Late Fee (%)</label>
            <input type="number" value={lateFeePercent} onChange={(e) => setField("lateFeePercent", e.target.value)}
              placeholder="0"
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300" />
          </div>
          <div>
            <label className="body-font text-xs text-zinc-500 block mb-1.5">Grace Period (days)</label>
            <input type="number" value={graceDays} onChange={(e) => setField("graceDays", e.target.value)}
              placeholder="7"
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300" />
          </div>
        </div>
      </SketchCard>

      {/* Reminder defaults */}
      <SketchCard className="border border-zinc-200/70 bg-white">
        <div className="flex items-center gap-2 mb-4">
          <span className="inline-flex items-center justify-center rounded-lg w-7 h-7 bg-[#EEFAF3] text-emerald-700">
            <Cog size={14} />
          </span>
          <p className="atlas-font text-base font-black text-[#1A1020]">Reminder Defaults</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="body-font text-xs text-zinc-500 block mb-1.5">Remind Before Due (days)</label>
            <input type="number" value={reminderDaysBefore} onChange={(e) => setField("reminderDaysBefore", e.target.value)}
              placeholder="3"
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300" />
          </div>
          <div className="sm:col-span-2">
            <label className="body-font text-xs text-zinc-500 block mb-2">Active Channels</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={smsEnabled} onChange={() => setField("smsEnabled", !smsEnabled)}
                  className="rounded border-zinc-300 text-[#427AB5] focus:ring-[#427AB5]" />
                <span className="inline-flex items-center gap-1.5 body-font text-sm text-zinc-700">
                  <Smartphone size={14} className="text-zinc-400" /> SMS
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={emailEnabled} onChange={() => setField("emailEnabled", !emailEnabled)}
                  className="rounded border-zinc-300 text-[#427AB5] focus:ring-[#427AB5]" />
                <span className="inline-flex items-center gap-1.5 body-font text-sm text-zinc-700">
                  <Mail size={14} className="text-zinc-400" /> Email
                </span>
              </label>
            </div>
          </div>
        </div>
      </SketchCard>

      {/* Channel configuration info */}
      <SketchCard className="border border-zinc-200/70 bg-white">
        <div className="flex items-center gap-2 mb-4">
          <span className="inline-flex items-center justify-center rounded-lg w-7 h-7 bg-[#FFF8EC] text-amber-700">
            <CreditCard size={14} />
          </span>
          <p className="atlas-font text-base font-black text-[#1A1020]">Integration Status</p>
        </div>
        <div className="space-y-3">
          {[
            { icon: MessageSquareText, label: "SMS Gateway", status: "Connected", color: "text-emerald-600" },
            { icon: Mail, label: "Email Service", status: "Connected", color: "text-emerald-600" },
            { icon: Smartphone, label: "Mobile Money / Bank Sync", status: "Not configured", color: "text-zinc-400" },
          ].map(({ icon: Icon, label, status, color }) => (
            <div key={label} className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5">
              <div className="flex items-center gap-2.5">
                <Icon size={14} className="text-zinc-500" />
                <span className="body-font text-sm text-zinc-700">{label}</span>
              </div>
              <span className={cn("body-font text-xs font-semibold", color)}>{status}</span>
            </div>
          ))}
        </div>
      </SketchCard>
    </div>
  );
}