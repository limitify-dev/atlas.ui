"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  ArrowLeft, Building2, Users, CreditCard,
  CheckCircle2, XCircle, Package, Mail, Phone,
  AlertTriangle, Pencil, X, Save, Upload, Plus, Send, Ban, RotateCcw, Trash2,
  CalendarDays, Clock3, Globe2, Check, Loader2, IdCard, Cpu, ChevronRight,
} from "lucide-react";
import { api } from "@/lib/api";
import TenantBillingPanel from "@/components/studio/TenantBillingPanel";

/** Platform modules Atlas Studio can enable / disable per tenant. */
const GATED_MODULES: { key: string; name: string; description: string }[] = [
  { key: "academics", name: "Academics", description: "Classes, subjects, timetable, gradebook, report cards." },
  { key: "attendance", name: "Attendance", description: "Campus check-in / check-out and in-class attendance." },
  { key: "finance", name: "Finance", description: "Fee structures, invoicing, payments and reporting." },
  { key: "connect", name: "Atlas Connect", description: "Messaging, announcements, events, moments and polls." },
];

interface Tenant {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  brandColor?: string;
  email?: string;
  phone?: string;
  domain?: string;
  timezone?: string;
  settings?: {
    attendance?: {
      startTime?: string;
      endTime?: string;
      schoolDays?: number[];
    };
  };
  status: string;
  subscriptionStatus?: string | null;
  suspendedManually?: boolean;
  suspensionReason?: string | null;
  createdAt: string;
  _count?: { users: number; teachers: number; grades: number; sections: number };
  studioSubscription?: {
    plan: string; status: string; startDate: string; endDate?: string; notes?: string;
  };
  tenantModules?: { enabled: boolean; module: { key: string; name: string; isCore: boolean } }[];
  adminInvites?: { id: string; name?: string; email?: string; phone?: string; role: string; status: string; createdAt: string }[];
}

interface User {
  id: string; name: string; email?: string; phone?: string;
  role: string; status: string; createdAt: string; avatar?: string;
}

const SUB_STATUS: Record<string, { label: string; bg: string; text: string }> = {
  TRIAL:         { label: "Trial",         bg: "bg-blue-50",    text: "text-blue-700" },
  ACTIVE:        { label: "Active",        bg: "bg-emerald-50", text: "text-emerald-700" },
  EXPIRING_SOON: { label: "Expiring Soon", bg: "bg-amber-50",   text: "text-amber-700" },
  EXPIRED:       { label: "Expired",       bg: "bg-rose-50",    text: "text-rose-700" },
  SUSPENDED:     { label: "Suspended",     bg: "bg-zinc-100",   text: "text-zinc-500" },
  CANCELLED:     { label: "Cancelled",     bg: "bg-zinc-100",   text: "text-zinc-500" },
};

const TENANT_STATUS: Record<string, { bg: string; text: string }> = {
  ACTIVE:    { bg: "bg-emerald-50", text: "text-emerald-700" },
  TRIAL:     { bg: "bg-blue-50",    text: "text-blue-700" },
  SUSPENDED: { bg: "bg-amber-50",   text: "text-amber-700" },
  CANCELLED: { bg: "bg-zinc-100",   text: "text-zinc-500" },
};

const PLANS = ["FREE", "BASIC", "PREMIUM", "ENTERPRISE"];
const SUB_STATUSES = ["TRIAL", "ACTIVE", "EXPIRED", "SUSPENDED", "CANCELLED"];
const TENANT_STATUSES = ["TRIAL", "ACTIVE", "SUSPENDED", "CANCELLED"];

function fmt(d?: string) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function toDateInput(d?: string) {
  if (!d) return "";
  return new Date(d).toISOString().split("T")[0];
}

function daysLeft(d?: string) {
  if (!d) return null;
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);
}

interface EditState {
  // tenant
  name: string;
  slug: string;
  email: string;
  phone: string;
  timezone: string;
  brandColor: string;
  domain: string;
  tenantStatus: string;
  attendanceStartTime: string;
  attendanceEndTime: string;
  schoolDays: number[];
  // subscription
  subPlan: string;
  subStatus: string;
  subEndDate: string;
  subNotes: string;
}

export default function TenantDetailPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [editState, setEditState] = useState<EditState | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [inviteForm, setInviteForm] = useState<{ name: string; email: string; role: string } | null>(null);
  const [inviteSaving, setInviteSaving] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteActionId, setInviteActionId] = useState<string | null>(null);
  const [inviteNotice, setInviteNotice] = useState<string | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [moduleState, setModuleState] = useState<Record<string, boolean>>({});
  const [moduleSaving, setModuleSaving] = useState<string | null>(null);

  const load = async () => {
    try {
      const [tenantRes, usersRes] = await Promise.all([
        api.get<Tenant>(`/studio/tenants/${tenantId}`),
        api.get<any>(`/users`, { tenantId }),
      ]);
      setTenant(tenantRes.data);
      setUsers(Array.isArray(usersRes.data) ? usersRes.data : (usersRes.data?.items ?? []));
      // Fail-open: a gated module with no explicit row counts as enabled.
      const rows = tenantRes.data?.tenantModules ?? [];
      const byKey = new Map(rows.map((r) => [r.module.key, r.enabled]));
      setModuleState(
        Object.fromEntries(
          GATED_MODULES.map((m) => [m.key, byKey.get(m.key) ?? true]),
        ),
      );
    } catch { /* empty */ }
    finally { setIsLoading(false); }
  };

  async function toggleModule(key: string) {
    if (!tenant) return;
    const next = { ...moduleState, [key]: !moduleState[key] };
    setModuleState(next);
    setModuleSaving(key);
    try {
      await api.patch(`/studio/tenants/${tenant.id}/modules`, {
        enabledModules: GATED_MODULES.map((m) => m.key).filter((k) => next[k]),
      });
    } catch {
      setModuleState(moduleState); // revert
    } finally {
      setModuleSaving(null);
    }
  }

  useEffect(() => { load(); }, [tenantId]);

  function openEdit() {
    if (!tenant) return;
    const sub = tenant.studioSubscription;
    setEditState({
      name: tenant.name,
      slug: tenant.slug ?? "",
      email: tenant.email ?? "",
      phone: tenant.phone ?? "",
      timezone: tenant.timezone ?? "",
      brandColor: tenant.brandColor ?? "",
      domain: tenant.domain ?? "",
      tenantStatus: tenant.status,
      attendanceStartTime: tenant.settings?.attendance?.startTime ?? "08:00",
      attendanceEndTime: tenant.settings?.attendance?.endTime ?? "17:00",
      schoolDays: tenant.settings?.attendance?.schoolDays ?? [1, 2, 3, 4, 5],
      subPlan: sub?.plan ?? "BASIC",
      subStatus: sub?.status ?? "TRIAL",
      subEndDate: toDateInput(sub?.endDate),
      subNotes: sub?.notes ?? "",
    });
    setLogoFile(null);
    setLogoPreview(null);
    setSaveError(null);
    setEditOpen(true);
  }

  async function handleSave() {
    if (!tenant || !editState) return;
    if (
      editState.attendanceStartTime >= editState.attendanceEndTime ||
      editState.schoolDays.length === 0
    ) {
      setSaveError(
        "Choose at least one school day and an end time after the start time.",
      );
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const fd = new FormData();
      if (editState.name) fd.append("name", editState.name);
      if (editState.slug) fd.append("slug", editState.slug);
      if (editState.email) fd.append("email", editState.email);
      if (editState.phone) fd.append("phone", editState.phone);
      if (editState.timezone) fd.append("timezone", editState.timezone);
      if (editState.brandColor) fd.append("brandColor", editState.brandColor);
      if (editState.domain) fd.append("domain", editState.domain);
      if (logoFile) fd.append("logoFile", logoFile);

      await Promise.all([
        api.patch(`/studio/tenants/${tenant.id}`, fd),
        api.patch(`/studio/tenants/${tenant.id}/status`, {
          status: editState.tenantStatus,
        }),
        api.patch(`/studio/tenants/${tenant.id}/subscription`, {
          plan: editState.subPlan || undefined,
          status: editState.subStatus || undefined,
          endDate: editState.subEndDate || undefined,
          notes: editState.subNotes,
        }),
        api.patch(`/studio/tenants/${tenant.id}/attendance-settings`, {
          startTime: editState.attendanceStartTime,
          endTime: editState.attendanceEndTime,
          schoolDays: editState.schoolDays,
        }),
      ]);
      setEditOpen(false);
      await load();
    } catch (e: any) {
      setSaveError(e?.response?.data?.message ?? "Failed to save changes.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateInvite() {
    if (!tenant || !inviteForm) return;
    if (!inviteForm.email.trim()) { setInviteError("Email is required."); return; }
    setInviteSaving(true);
    setInviteError(null);
    setInviteNotice(null);
    try {
      const res = await api.post<any>(`/studio/tenants/${tenant.id}/invites`, {
        email: inviteForm.email.trim(),
        name: inviteForm.name.trim() || undefined,
        role: inviteForm.role,
      });
      const inv = res.data ?? res;
      if (inv?.emailSent === false) {
        const link = inv?.token
          ? `${window.location.origin}/admin-setup?token=${inv.token}`
          : null;
        setInviteNotice(
          `Invite created, but the email could not be sent (check SMTP config).${
            link ? ` Share this link manually: ${link}` : ""
          }`,
        );
      }
      setInviteForm(null);
      await load();
    } catch (e: any) {
      setInviteError(e?.message ?? "Failed to send invite.");
    } finally {
      setInviteSaving(false);
    }
  }

  async function handleRevokeInvite(inviteId: string) {
    setInviteActionId(inviteId);
    try {
      await api.patch(`/studio/invites/${inviteId}/revoke`);
      await load();
    } catch { /* silent */ }
    finally { setInviteActionId(null); }
  }

  async function handleDeleteInvite(inviteId: string) {
    if (!window.confirm("Permanently delete this invite record?")) return;
    setInviteActionId(inviteId);
    try {
      await api.delete(`/studio/invites/${inviteId}`);
      await load();
    } catch { /* silent */ }
    finally { setInviteActionId(null); }
  }

  async function handleDeleteUser(userId: string) {
    if (!tenant) return;
    if (!window.confirm("Remove this admin? This action cannot be undone.")) return;
    setDeletingUserId(userId);
    try {
      await api.delete(`/studio/tenants/${tenant.id}/users/${userId}`);
      await load();
    } catch { /* silent */ }
    finally { setDeletingUserId(null); }
  }

  async function handleResendInvite(inviteId: string) {
    setInviteActionId(inviteId);
    setInviteNotice(null);
    try {
      const res = await api.patch<any>(`/studio/invites/${inviteId}/resend`);
      const out = res.data ?? res;
      if (out?.emailSent === false) {
        setInviteNotice(
          out?.message ??
            "The invite email could not be sent — check SMTP configuration.",
        );
      }
      await load();
    } catch (e: any) {
      setInviteNotice(
        e?.message ??
          "Resend failed — the API rejected the request (check the server logs / SMTP config).",
      );
    } finally {
      setInviteActionId(null);
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-zinc-100 rounded-lg" />
        <div className="h-28 bg-zinc-100 rounded-xl" />
        <div className="grid grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => <div key={i} className="h-20 bg-zinc-100 rounded-xl" />)}
        </div>
      </div>
    );
  }

  if (!tenant) {
    return <div className="body-font text-sm text-rose-500">Tenant not found.</div>;
  }

  const sub = tenant.studioSubscription;
  const subPlan = sub?.plan;
  const subStartDate = sub?.startDate;
  const subEndDate = sub?.endDate;
  // A manual suspension is a deliberate lockout and must always be visible
  // here, regardless of the plan/status set below — otherwise this badge
  // could read "Active" for a tenant that's actually blocked. Otherwise,
  // reflect exactly what's set on StudioSubscription (what admins directly
  // edit), not the background computed engine.
  const effectiveSubStatus = tenant.suspendedManually ? "SUSPENDED" : sub?.status;
  const subSt = SUB_STATUS[effectiveSubStatus ?? ""] ?? SUB_STATUS.TRIAL;
  const tenantSt = TENANT_STATUS[tenant.status] ?? TENANT_STATUS.TRIAL;
  const remaining = daysLeft(subEndDate ?? undefined);
  const invites = tenant.adminInvites ?? [];
  const admins = users.filter((u) => u.role === "ADMIN");
  const attendanceSchedule = tenant.settings?.attendance;
  const attendanceConfigured = Boolean(
    attendanceSchedule?.startTime && attendanceSchedule?.endTime,
  );

  return (
    <>
      <div className="max-w-4xl mx-auto space-y-5">

        {/* Back */}
        <a href="/studio/tenants" className="inline-flex items-center gap-1.5 body-font text-xs text-zinc-400 hover:text-zinc-700 transition-colors">
          <ArrowLeft size={12} /> Tenants
        </a>

        {/* Identity card */}
        <div className="bg-white border border-zinc-100 rounded-xl p-5 flex items-start gap-4">
          {tenant.logo ? (
            <img src={tenant.logo} alt={tenant.name} className="h-12 w-12 rounded-xl object-cover border border-zinc-100 shrink-0" />
          ) : (
            <div
              className="h-12 w-12 rounded-xl flex items-center justify-center text-white text-lg font-bold shrink-0"
              style={{ backgroundColor: tenant.brandColor ?? "#0F0A18" }}
            >
              {tenant.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="atlas-font text-xl font-black text-[#1A1020] tracking-tight leading-none">{tenant.name}</h1>
              <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${tenantSt.bg} ${tenantSt.text}`}>
                {tenant.status.charAt(0) + tenant.status.slice(1).toLowerCase()}
              </span>
            </div>
            <p className="body-font text-[11px] text-zinc-400 font-mono mt-1">{tenant.slug}</p>
            <div className="flex items-center gap-4 mt-2 flex-wrap">
              {tenant.email && (
                <span className="inline-flex items-center gap-1 body-font text-xs text-zinc-500">
                  <Mail size={10} className="text-zinc-300" /> {tenant.email}
                </span>
              )}
              {tenant.phone && (
                <span className="inline-flex items-center gap-1 body-font text-xs text-zinc-500">
                  <Phone size={10} className="text-zinc-300" /> {tenant.phone}
                </span>
              )}
              {tenant.timezone && (
                <span className="body-font text-xs text-zinc-400">{tenant.timezone}</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <p className="body-font text-[10px] text-zinc-400">Since {fmt(tenant.createdAt)}</p>
            <button
              onClick={openEdit}
              className="inline-flex items-center gap-1.5 body-font text-xs font-medium text-zinc-500 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-lg px-3 py-1.5 transition-colors"
            >
              <Pencil size={11} /> Edit
            </button>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          {[
            { label: "Total Users",  value: tenant._count?.users ?? 0,    icon: Users,     accent: "#7BA7D4" },
            { label: "Teachers",     value: tenant._count?.teachers ?? 0, icon: Users,     accent: "#A78FD4" },
            { label: "Staff",        value: users.filter(u => u.role === "STAFF").length,   icon: Users,  accent: "#6EBF8B" },
            { label: "Admins",       value: users.filter(u => u.role === "ADMIN").length,   icon: Building2, accent: "#E4A95C" },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="bg-white border border-zinc-100 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="body-font text-xs text-zinc-400">{s.label}</span>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${s.accent}18`, color: s.accent }}>
                    <Icon size={12} strokeWidth={2} />
                  </span>
                </div>
                <p className="atlas-font text-2xl font-black text-[#1A1020] leading-none">{s.value}</p>
              </div>
            );
          })}
        </div>

        {/* School operating schedule */}
        <div className="overflow-hidden rounded-xl border border-zinc-100 bg-white">
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Clock3 size={13} className="text-[#427AB5]" />
              <span className="body-font text-xs font-semibold uppercase tracking-wider text-zinc-600">
                School Day
              </span>
            </div>
            <span
              className={`rounded-full px-2 py-1 body-font text-[10px] font-semibold ${
                attendanceConfigured
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {attendanceConfigured ? "Configured" : "Setup required"}
            </span>
          </div>
          <div className="grid gap-5 px-5 py-4 sm:grid-cols-[1fr_1fr_1.4fr]">
            <div>
              <p className="body-font text-[10px] uppercase tracking-wide text-zinc-400">
                Starts
              </p>
              <p className="mt-1 atlas-font text-xl font-black text-[#1A1020]">
                {attendanceSchedule?.startTime ?? "—"}
              </p>
            </div>
            <div>
              <p className="body-font text-[10px] uppercase tracking-wide text-zinc-400">
                Ends
              </p>
              <p className="mt-1 atlas-font text-xl font-black text-[#1A1020]">
                {attendanceSchedule?.endTime ?? "—"}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 body-font text-[10px] uppercase tracking-wide text-zinc-400">
                <Globe2 size={9} /> {tenant.timezone ?? "UTC"}
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                {[
                  [1, "Mon"],
                  [2, "Tue"],
                  [3, "Wed"],
                  [4, "Thu"],
                  [5, "Fri"],
                  [6, "Sat"],
                  [0, "Sun"],
                ].map(([value, label]) => {
                  const active = (
                    attendanceSchedule?.schoolDays ?? []
                  ).includes(Number(value));
                  return (
                    <span
                      key={value}
                      className={`rounded-md px-2 py-1 body-font text-[9px] font-semibold ${
                        active
                          ? "bg-[#427AB5]/10 text-[#427AB5]"
                          : "bg-zinc-50 text-zinc-300"
                      }`}
                    >
                      {label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Card Management & Devices — super-admin-only operations, moved fully into Studio */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <a
            href={`/studio/tenants/${tenant.id}/cards`}
            className="flex items-center gap-3 rounded-xl border border-zinc-100 bg-white p-4 transition-colors hover:border-zinc-200 hover:bg-zinc-50/60"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF4FB] text-[#406AAF]">
              <IdCard size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="body-font text-sm font-semibold text-[#1A1020]">Card Management</p>
              <p className="body-font text-[11px] text-zinc-400">
                Register, assign and track scan cards for this school.
              </p>
            </div>
            <ChevronRight size={14} className="shrink-0 text-zinc-300" />
          </a>
          <a
            href={`/studio/tenants/${tenant.id}/devices`}
            className="flex items-center gap-3 rounded-xl border border-zinc-100 bg-white p-4 transition-colors hover:border-zinc-200 hover:bg-zinc-50/60"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF4FB] text-[#406AAF]">
              <Cpu size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="body-font text-sm font-semibold text-[#1A1020]">Devices</p>
              <p className="body-font text-[11px] text-zinc-400">
                Register and monitor campus check-in scanners.
              </p>
            </div>
            <ChevronRight size={14} className="shrink-0 text-zinc-300" />
          </a>
        </div>

        {/* Admin Access: accounts + invites */}
        <p className="body-font text-[10px] font-semibold text-zinc-400 uppercase tracking-wider px-1">Admin Access</p>

        {/* Admin Accounts */}
        <div className="bg-white border border-zinc-100 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-100">
            <div className="flex items-center gap-2">
              <Users size={13} className="text-zinc-300" />
              <span className="body-font text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                Admin Accounts <span className="text-zinc-300 font-normal">({admins.length})</span>
              </span>
            </div>
          </div>
          {admins.length === 0 ? (
            <p className="px-5 py-4 body-font text-sm text-zinc-400">No admin accounts yet.</p>
          ) : (
            <ul>
              {admins.map((u, i) => (
                <li key={u.id} className={`flex items-center gap-3 px-5 py-3 ${i > 0 ? "border-t border-zinc-50" : ""}`}>
                  <div className="h-7 w-7 rounded-full bg-zinc-100 flex items-center justify-center shrink-0">
                    {u.avatar
                      ? <img src={u.avatar} className="h-7 w-7 rounded-full object-cover" alt={u.name} />
                      : <span className="body-font text-[10px] font-semibold text-zinc-500">{u.name.charAt(0).toUpperCase()}</span>
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="body-font text-xs font-semibold text-[#1A1020] truncate">{u.name}</p>
                    <p className="body-font text-[10px] text-zinc-400 truncate">{u.email ?? u.phone ?? "—"}</p>
                  </div>
                  <span className={`body-font text-[10px] font-semibold rounded-full px-2 py-0.5 ${
                    u.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500"
                  }`}>
                    {u.status.charAt(0) + u.status.slice(1).toLowerCase()}
                  </span>
                  <button
                    onClick={() => handleDeleteUser(u.id)}
                    disabled={deletingUserId === u.id}
                    title="Remove admin"
                    className="ml-1 text-zinc-300 hover:text-rose-500 disabled:opacity-40 transition-colors shrink-0"
                  >
                    <Trash2 size={12} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Admin Invites */}
        <div className="bg-white border border-zinc-100 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-100">
            <div className="flex items-center gap-2">
              <Mail size={13} className="text-zinc-300" />
              <span className="body-font text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                Admin Invites
                {invites.length > 0 && (
                  <span className="text-zinc-300 font-normal ml-1">({invites.length})</span>
                )}
              </span>
            </div>
            {!inviteForm && (
              <button
                onClick={() => { setInviteForm({ name: "", email: "", role: "ADMIN" }); setInviteError(null); }}
                className="inline-flex items-center gap-1 body-font text-[11px] font-medium text-zinc-500 hover:text-[#1A1020] transition-colors"
              >
                <Plus size={11} /> New Invite
              </button>
            )}
          </div>

          {inviteNotice && (
            <div className="mx-5 mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
              <AlertTriangle size={13} className="mt-0.5 shrink-0 text-amber-600" />
              <p className="body-font text-[11px] leading-relaxed text-amber-800 break-all">
                {inviteNotice}
              </p>
              <button
                onClick={() => setInviteNotice(null)}
                className="ml-auto shrink-0 text-amber-500 hover:text-amber-700"
              >
                <X size={12} />
              </button>
            </div>
          )}

          {/* Inline create form */}
          {inviteForm && (
            <div className="px-5 py-4 border-b border-zinc-100 space-y-3">
              {inviteError && <p className="body-font text-xs text-rose-600">{inviteError}</p>}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="body-font text-[11px] text-zinc-400 block mb-1">Name</label>
                  <input
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
                    placeholder="Full name"
                    value={inviteForm.name}
                    onChange={e => setInviteForm(f => f && ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="body-font text-[11px] text-zinc-400 block mb-1">Email <span className="text-rose-400">*</span></label>
                  <input
                    type="email"
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
                    placeholder="admin@school.com"
                    value={inviteForm.email}
                    onChange={e => setInviteForm(f => f && ({ ...f, email: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="body-font text-[11px] text-zinc-400 block mb-1">Role</label>
                  <select
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
                    value={inviteForm.role}
                    onChange={e => setInviteForm(f => f && ({ ...f, role: e.target.value }))}
                  >
                    <option value="ADMIN">Admin</option>
                    <option value="TEACHER">Teacher</option>
                    <option value="STAFF">Staff</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleCreateInvite}
                  disabled={inviteSaving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F0A18] px-3 py-1.5 body-font text-xs font-semibold text-white disabled:opacity-60"
                >
                  <Send size={11} /> {inviteSaving ? "Sending…" : "Send Invite"}
                </button>
                <button
                  onClick={() => { setInviteForm(null); setInviteError(null); }}
                  className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs text-zinc-500 hover:bg-zinc-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {invites.length === 0 && !inviteForm ? (
            <p className="px-5 py-4 body-font text-sm text-zinc-400">No invites sent yet.</p>
          ) : (
            <ul>
              {invites.map((inv, i) => (
                <li key={inv.id} className={`flex items-center gap-3 px-5 py-3 ${i > 0 ? "border-t border-zinc-50" : ""}`}>
                  <div className="flex-1 min-w-0">
                    <p className="body-font text-xs font-medium text-[#1A1020] truncate">
                      {inv.name ? <><span>{inv.name}</span><span className="text-zinc-400 font-normal"> · </span></> : null}
                      {inv.email ?? inv.phone ?? "—"}
                    </p>
                    <p className="body-font text-[10px] text-zinc-400 mt-0.5">{inv.role} · Sent {fmt(inv.createdAt)}</p>
                  </div>
                  <span className={`body-font text-[10px] font-semibold rounded-full px-2 py-0.5 shrink-0 ${
                    inv.status === "PENDING" ? "bg-amber-50 text-amber-700"
                    : inv.status === "CLAIMED" ? "bg-emerald-50 text-emerald-700"
                    : "bg-zinc-100 text-zinc-500"
                  }`}>
                    {inv.status.charAt(0) + inv.status.slice(1).toLowerCase()}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {inv.status === "PENDING" && inv.email && (
                      <button
                        onClick={() => handleResendInvite(inv.id)}
                        disabled={inviteActionId === inv.id}
                        title="Resend email"
                        className="inline-flex items-center gap-1 body-font text-[11px] text-zinc-400 hover:text-blue-600 disabled:opacity-40 transition-colors px-1.5 py-1 rounded"
                      >
                        <RotateCcw size={11} /> Resend
                      </button>
                    )}
                    {inv.status === "PENDING" && (
                      <button
                        onClick={() => handleRevokeInvite(inv.id)}
                        disabled={inviteActionId === inv.id}
                        title="Revoke invite"
                        className="inline-flex items-center gap-1 body-font text-[11px] text-zinc-400 hover:text-amber-600 disabled:opacity-40 transition-colors px-1.5 py-1 rounded"
                      >
                        <Ban size={11} /> Revoke
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteInvite(inv.id)}
                      disabled={inviteActionId === inv.id}
                      title="Delete invite"
                      className="inline-flex items-center gap-1 body-font text-[11px] text-zinc-300 hover:text-rose-600 disabled:opacity-40 transition-colors px-1.5 py-1 rounded"
                    >
                      <Trash2 size={11} /> Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Subscription */}
        <div className="bg-white border border-zinc-100 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-100">
            <div className="flex items-center gap-2">
              <CreditCard size={13} className="text-zinc-300" />
              <span className="body-font text-xs font-semibold text-zinc-600 uppercase tracking-wider">Subscription</span>
            </div>
            <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${subSt.bg} ${subSt.text}`}>
              {subSt.label}
            </span>
          </div>
          {subPlan ? (
            <div className="px-5 py-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="body-font text-[10px] text-zinc-400 uppercase tracking-wider mb-1">Plan</p>
                <p className="body-font text-sm font-semibold text-[#1A1020]">{subPlan}</p>
              </div>
              <div>
                <p className="body-font text-[10px] text-zinc-400 uppercase tracking-wider mb-1">Started</p>
                <p className="body-font text-sm text-zinc-600">{fmt(subStartDate)}</p>
              </div>
              <div>
                <p className="body-font text-[10px] text-zinc-400 uppercase tracking-wider mb-1">Expires</p>
                <p className="body-font text-sm text-zinc-600">{fmt(subEndDate)}</p>
              </div>
              <div>
                <p className="body-font text-[10px] text-zinc-400 uppercase tracking-wider mb-1">Remaining</p>
                {remaining === null ? (
                  <p className="body-font text-sm text-zinc-400">—</p>
                ) : remaining < 0 ? (
                  <p className="body-font text-sm font-semibold text-rose-600 flex items-center gap-1">
                    <AlertTriangle size={11} /> Expired
                  </p>
                ) : remaining <= 7 ? (
                  <p className="body-font text-sm font-semibold text-amber-600">{remaining}d left</p>
                ) : (
                  <p className="body-font text-sm text-zinc-600">{remaining}d left</p>
                )}
              </div>
            </div>
          ) : (
            <p className="px-5 py-4 body-font text-sm text-zinc-400">No subscription found.</p>
          )}
        </div>

        {/* Billing & Subscription (manual payments + enforcement) */}
        <TenantBillingPanel tenantId={tenant.id} />

        {/* Modules — per-tenant access to Academics / Attendance / Finance */}
        <div className="bg-white border border-zinc-100 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-100">
            <div className="flex items-center gap-2">
              <Package size={13} className="text-zinc-300" />
              <span className="body-font text-xs font-semibold text-zinc-600 uppercase tracking-wider">Modules</span>
            </div>
            <span className="body-font text-[10px] text-zinc-400">
              {GATED_MODULES.filter((m) => moduleState[m.key] ?? true).length}/{GATED_MODULES.length} enabled
            </span>
          </div>
          <div className="px-5 py-4 flex flex-wrap gap-2">
            {GATED_MODULES.map((mod) => {
              const enabled = moduleState[mod.key] ?? true;
              const busy = moduleSaving === mod.key;
              return (
                <button
                  key={mod.key}
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  title={mod.description}
                  disabled={busy}
                  onClick={() => toggleModule(mod.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 body-font text-xs font-medium transition-colors disabled:opacity-50 ${
                    enabled
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      : "border-zinc-200 bg-white text-zinc-400 hover:border-zinc-300"
                  }`}
                >
                  {busy ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : enabled ? (
                    <Check size={12} />
                  ) : (
                    <X size={12} />
                  )}
                  {mod.name}
                </button>
              );
            })}
          </div>
          <p className="body-font px-5 pb-3 text-[10px] text-zinc-400">
            Disabling a module hides it from the school&rsquo;s admin portal and returns 403 from its API.
          </p>
        </div>

      </div>

      {/* Edit drawer */}
      {editOpen && editState && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/20 z-40"
            onClick={() => setEditOpen(false)}
          />
          {/* Panel */}
          <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl z-50 flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
              <h2 className="atlas-font text-base font-black text-[#1A1020] tracking-tight">Edit Tenant</h2>
              <button onClick={() => setEditOpen(false)} className="text-zinc-400 hover:text-zinc-700 transition-colors">
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">

              {/* Tenant info */}
              <section>
                <p className="body-font text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-3">Tenant Info</p>
                <div className="space-y-3">
                  <Field label="Logo">
                    <div className="flex items-center gap-3">
                      {(logoPreview ?? tenant.logo) ? (
                        <img
                          src={logoPreview ?? tenant.logo}
                          alt="Logo"
                          className="h-12 w-12 rounded-xl object-cover border border-zinc-200 shrink-0"
                        />
                      ) : (
                        <div
                          className="h-12 w-12 rounded-xl flex items-center justify-center text-white text-lg font-bold shrink-0"
                          style={{ backgroundColor: editState.brandColor || tenant.brandColor || "#0F0A18" }}
                        >
                          {tenant.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() => logoInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 body-font text-xs font-medium text-zinc-500 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-lg px-3 py-1.5 transition-colors"
                        >
                          <Upload size={11} /> {logoFile ? "Change" : "Upload logo"}
                        </button>
                        {logoFile && (
                          <button
                            type="button"
                            onClick={() => { setLogoFile(null); setLogoPreview(null); if (logoInputRef.current) logoInputRef.current.value = ""; }}
                            className="body-font text-[11px] text-zinc-400 hover:text-zinc-600 text-left"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setLogoFile(file);
                          setLogoPreview(URL.createObjectURL(file));
                        }}
                      />
                    </div>
                  </Field>
                  <Field label="Name">
                    <input
                      className={inputCls}
                      value={editState.name}
                      onChange={e => setEditState(s => s && ({ ...s, name: e.target.value }))}
                    />
                  </Field>
                  <Field label="Slug">
                    <input
                      className={`${inputCls} font-mono`}
                      value={editState.slug}
                      onChange={e => setEditState(s => s && ({ ...s, slug: e.target.value }))}
                    />
                  </Field>
                  <Field label="Email">
                    <input
                      type="email"
                      className={inputCls}
                      value={editState.email}
                      onChange={e => setEditState(s => s && ({ ...s, email: e.target.value }))}
                    />
                  </Field>
                  <Field label="Phone">
                    <input
                      className={inputCls}
                      value={editState.phone}
                      onChange={e => setEditState(s => s && ({ ...s, phone: e.target.value }))}
                    />
                  </Field>
                  <Field label="Domain">
                    <input
                      className={inputCls}
                      value={editState.domain}
                      onChange={e => setEditState(s => s && ({ ...s, domain: e.target.value }))}
                    />
                  </Field>
                  <Field label="Timezone">
                    <input
                      className={inputCls}
                      value={editState.timezone}
                      onChange={e => setEditState(s => s && ({ ...s, timezone: e.target.value }))}
                    />
                  </Field>
                  <Field label="Brand Color">
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        className="h-8 w-10 rounded border border-zinc-200 cursor-pointer p-0.5"
                        value={editState.brandColor || "#0F0A18"}
                        onChange={e => setEditState(s => s && ({ ...s, brandColor: e.target.value }))}
                      />
                      <input
                        className={`${inputCls} flex-1 font-mono`}
                        value={editState.brandColor}
                        onChange={e => setEditState(s => s && ({ ...s, brandColor: e.target.value }))}
                      />
                    </div>
                  </Field>
                  <Field label="Status">
                    <select
                      className={inputCls}
                      value={editState.tenantStatus}
                      onChange={e => setEditState(s => s && ({ ...s, tenantStatus: e.target.value }))}
                    >
                      {TENANT_STATUSES.map(st => (
                        <option key={st} value={st}>{st.charAt(0) + st.slice(1).toLowerCase()}</option>
                      ))}
                    </select>
                  </Field>
                </div>
              </section>

              {/* School day */}
              <section>
                <p className="mb-3 body-font text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  School Day
                </p>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-4">
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Start time">
                      <input
                        type="time"
                        className={inputCls}
                        value={editState.attendanceStartTime}
                        onChange={(event) =>
                          setEditState((state) =>
                            state && {
                              ...state,
                              attendanceStartTime: event.target.value,
                            },
                          )
                        }
                      />
                    </Field>
                    <Field label="End time">
                      <input
                        type="time"
                        className={inputCls}
                        value={editState.attendanceEndTime}
                        onChange={(event) =>
                          setEditState((state) =>
                            state && {
                              ...state,
                              attendanceEndTime: event.target.value,
                            },
                          )
                        }
                      />
                    </Field>
                  </div>
                  <div className="mt-3">
                    <p className="mb-2 flex items-center gap-1 body-font text-[11px] font-medium text-zinc-500">
                      <CalendarDays size={10} /> Operating days
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        [1, "Mon"],
                        [2, "Tue"],
                        [3, "Wed"],
                        [4, "Thu"],
                        [5, "Fri"],
                        [6, "Sat"],
                        [0, "Sun"],
                      ].map(([value, label]) => {
                        const day = Number(value);
                        const selected = editState.schoolDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() =>
                              setEditState((state) =>
                                state && {
                                  ...state,
                                  schoolDays: selected
                                    ? state.schoolDays.filter(
                                        (item) => item !== day,
                                      )
                                    : [...state.schoolDays, day],
                                },
                              )
                            }
                            className={`rounded-lg border px-2.5 py-1.5 body-font text-[10px] font-semibold ${
                              selected
                                ? "border-[#427AB5] bg-[#427AB5] text-white"
                                : "border-zinc-200 bg-white text-zinc-500"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>

              {/* Subscription */}
              <section>
                <p className="body-font text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-3">Subscription</p>
                <div className="space-y-3">
                  <Field label="Plan">
                    <select
                      className={inputCls}
                      value={editState.subPlan}
                      onChange={e => setEditState(s => s && ({ ...s, subPlan: e.target.value }))}
                    >
                      {PLANS.map(p => (
                        <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Status">
                    <select
                      className={inputCls}
                      value={editState.subStatus}
                      onChange={e => setEditState(s => s && ({ ...s, subStatus: e.target.value }))}
                    >
                      {SUB_STATUSES.map(st => (
                        <option key={st} value={st}>{st.charAt(0) + st.slice(1).toLowerCase()}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="End Date">
                    <input
                      type="date"
                      className={inputCls}
                      value={editState.subEndDate}
                      onChange={e => setEditState(s => s && ({ ...s, subEndDate: e.target.value }))}
                    />
                  </Field>
                  <Field label="Notes">
                    <textarea
                      className={`${inputCls} resize-none`}
                      rows={3}
                      value={editState.subNotes}
                      onChange={e => setEditState(s => s && ({ ...s, subNotes: e.target.value }))}
                    />
                  </Field>
                </div>
              </section>

            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-zinc-100 space-y-2">
              {saveError && (
                <p className="body-font text-xs text-rose-600">{saveError}</p>
              )}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setEditOpen(false)}
                  className="flex-1 body-font text-sm font-medium text-zinc-600 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-lg py-2 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 body-font text-sm font-semibold text-white bg-[#1A1020] hover:bg-[#2d1f3d] rounded-lg py-2 transition-colors disabled:opacity-50"
                >
                  <Save size={13} />
                  {saving ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}

const inputCls = "w-full body-font text-sm text-[#1A1020] bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#7BA7D4]/40 focus:border-[#7BA7D4]";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block body-font text-[11px] text-zinc-500 font-medium mb-1">{label}</label>
      {children}
    </div>
  );
}
