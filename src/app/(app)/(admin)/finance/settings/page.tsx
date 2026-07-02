"use client";

import { useState, useEffect } from "react";
import { Cog, CreditCard, DollarSign, Mail, MessageSquareText, Save, Smartphone, Loader2 } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

export default function FinanceSettingsPage() {
  const { user } = useAuth();
  const [currency, setCurrency] = useState("USD");
  const [lateFeePercent, setLateFeePercent] = useState("0");
  const [graceDays, setGraceDays] = useState("7");
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [reminderDaysBefore, setReminderDaysBefore] = useState("3");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch current tenant settings on mount
  useEffect(() => {
    async function fetchSettings() {
      try {
        setLoading(true);
        
        if (user?.tenantId) {
          // Fetch tenant settings using the api client (which proxies to /api/atlas)
          const tenantResponse = await api.get<any>(`/tenants/${user.tenantId}`);
          if (tenantResponse.data?.settings) {
            const settings = tenantResponse.data.settings;
            if (settings.currency) setCurrency(settings.currency);
            if (settings.lateFeePercent !== undefined) setLateFeePercent(String(settings.lateFeePercent));
            if (settings.graceDays !== undefined) setGraceDays(String(settings.graceDays));
            if (settings.smsEnabled !== undefined) setSmsEnabled(settings.smsEnabled);
            if (settings.emailEnabled !== undefined) setEmailEnabled(settings.emailEnabled);
            if (settings.reminderDaysBefore !== undefined) setReminderDaysBefore(String(settings.reminderDaysBefore));
          }
        } else {
          setError('No tenant information available');
        }
      } catch (err) {
        setError('Failed to load settings: ' + (err instanceof Error ? err.message : 'Unknown error'));
      } finally {
        setLoading(false);
      }
    }
    fetchSettings();
  }, [user]);

  async function handleSave() {
    try {
      setSaving(true);
      setError(null);
      
      if (!user?.tenantId) {
        throw new Error('No tenant information found');
      }

      // Update tenant settings using the new settings endpoint
      await api.patch(`/tenants/${user.tenantId}/settings`, {
        currency,
        lateFeePercent: Number(lateFeePercent),
        graceDays: Number(graceDays),
        smsEnabled,
        emailEnabled,
        reminderDaysBefore: Number(reminderDaysBefore),
      });

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  }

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
            {saved ? "Saved" : saving ? "Saving..." : "Save Settings"}
          </button>
        }
      />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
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
            <select value={currency} onChange={(e) => setCurrency(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700">
              <option>RWF</option>
              <option>USD</option>
            </select>
          </div>
          <div>
            <label className="body-font text-xs text-zinc-500 block mb-1.5">Late Fee (%)</label>
            <input type="number" value={lateFeePercent} onChange={(e) => setLateFeePercent(e.target.value)}
              placeholder="0"
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300" />
          </div>
          <div>
            <label className="body-font text-xs text-zinc-500 block mb-1.5">Grace Period (days)</label>
            <input type="number" value={graceDays} onChange={(e) => setGraceDays(e.target.value)}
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
            <input type="number" value={reminderDaysBefore} onChange={(e) => setReminderDaysBefore(e.target.value)}
              placeholder="3"
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm outline-none text-zinc-700 placeholder-zinc-300" />
          </div>
          <div className="sm:col-span-2">
            <label className="body-font text-xs text-zinc-500 block mb-2">Active Channels</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={smsEnabled} onChange={() => setSmsEnabled(!smsEnabled)}
                  className="rounded border-zinc-300 text-[#427AB5] focus:ring-[#427AB5]" />
                <span className="inline-flex items-center gap-1.5 body-font text-sm text-zinc-700">
                  <Smartphone size={14} className="text-zinc-400" /> SMS
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={emailEnabled} onChange={() => setEmailEnabled(!emailEnabled)}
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