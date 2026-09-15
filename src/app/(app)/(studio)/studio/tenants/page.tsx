"use client";

import { useEffect, useRef, useState } from "react";
import { TableSkeleton } from "@/components/ui/Skeletons";
import {
  Building2,
  CalendarDays,
  ChevronRight,
  Clock3,
  Globe2,
  Plus,
  Search,
  Upload,
  X,
} from "lucide-react";
import { api } from "@/lib/api";

interface Tenant {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  brandColor?: string;
  email?: string;
  phone?: string;
  timezone?: string;
  status: string;
  subscriptionStatus?: string | null;
  suspendedManually?: boolean;
  suspensionReason?: string | null;
  createdAt: string;
  studioSubscription?: { plan: string; status: string };
  _count?: { users: number; teachers: number };
}

const SUB_STATUS_CONFIG: Record<string, { bg: string; text: string; label: string }> = {
  TRIAL:         { bg: "bg-blue-50",    text: "text-blue-700",    label: "Trial" },
  ACTIVE:        { bg: "bg-emerald-50", text: "text-emerald-700", label: "Active" },
  EXPIRING_SOON: { bg: "bg-amber-50",   text: "text-amber-700",   label: "Expiring Soon" },
  EXPIRED:       { bg: "bg-rose-50",    text: "text-rose-700",    label: "Expired" },
  SUSPENDED:     { bg: "bg-rose-50",    text: "text-rose-700",    label: "Suspended" },
  CANCELLED:     { bg: "bg-zinc-100",   text: "text-zinc-500",    label: "Cancelled" },
};

const STATUS_CONFIG: Record<string, { bg: string; text: string }> = {
  ACTIVE:    { bg: "bg-emerald-50",  text: "text-emerald-700" },
  TRIAL:     { bg: "bg-blue-50",     text: "text-blue-700" },
  SUSPENDED: { bg: "bg-amber-50",    text: "text-amber-700" },
  CANCELLED: { bg: "bg-zinc-100",    text: "text-zinc-500" },
};

const COMMON_TIMEZONES = [
  "UTC",
  "Africa/Kigali",
  "Africa/Kampala",
  "Africa/Nairobi",
  "Africa/Dar_es_Salaam",
  "Africa/Lagos",
  "Africa/Johannesburg",
  "Europe/London",
  "America/New_York",
  "Asia/Dubai",
];

export default function StudioTenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    name: "", slug: "", adminEmail: "",
    plan: "BASIC", trialDays: "30",
    timezone: "UTC", attendanceStartTime: "08:00",
    attendanceEndTime: "17:00", schoolDays: [1, 2, 3, 4, 5],
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const load = () => {
    setIsLoading(true);
    api.get<any>("/studio/tenants")
      .then((r) => setTenants(Array.isArray(r.data) ? r.data : []))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  };

  useEffect(() => { load(); }, []);

  const filtered = tenants.filter((t) =>
    !query ||
    t.name.toLowerCase().includes(query.toLowerCase()) ||
    t.slug.toLowerCase().includes(query.toLowerCase())
  );

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  }

  function clearLogo() {
    setLogoFile(null);
    setLogoPreview(null);
    if (logoInputRef.current) logoInputRef.current.value = "";
  }

  function resetCreate() {
    setShowCreate(false);
    setForm({
      name: "",
      slug: "",
      adminEmail: "",
      plan: "BASIC",
      trialDays: "30",
      timezone: "UTC",
      attendanceStartTime: "08:00",
      attendanceEndTime: "17:00",
      schoolDays: [1, 2, 3, 4, 5],
    });
    clearLogo();
    setSaveError("");
  }

  async function handleCreate() {
    if (!form.name.trim() || !form.slug.trim()) {
      setSaveError("Name and slug are required.");
      return;
    }
    if (
      form.attendanceStartTime >= form.attendanceEndTime ||
      form.schoolDays.length === 0
    ) {
      setSaveError(
        "Choose at least one school day and an end time after the start time.",
      );
      return;
    }
    setIsSaving(true);
    setSaveError("");
    try {
      const res = await api.post<{ tenant: { id: string } }>("/studio/tenants", {
        name: form.name.trim(),
        slug: form.slug.trim().toLowerCase().replace(/\s+/g, "-"),
        adminEmail: form.adminEmail.trim() || undefined,
        plan: form.plan,
        trialDays: parseInt(form.trialDays) || 30,
        timezone: form.timezone,
        attendanceStartTime: form.attendanceStartTime,
        attendanceEndTime: form.attendanceEndTime,
        schoolDays: form.schoolDays,
      });

      // Upload logo if selected
      if (logoFile) {
        const tenantId = res.data?.tenant?.id;
        if (tenantId) {
          const fd = new FormData();
          fd.append("logoFile", logoFile);
          await api.patch(`/studio/tenants/${tenantId}`, fd);
        }
      }

      resetCreate();
      load();
    } catch {
      setSaveError("Failed to create tenant.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="atlas-font text-xl font-black text-[#1A1020] tracking-tight">Tenants</h1>
          <p className="body-font text-sm text-zinc-400 mt-0.5">Schools subscribed to Atlas.</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#427AB5] px-3 py-2 body-font text-xs font-semibold text-white hover:opacity-90 transition-opacity"
        >
          <Plus size={12} /> New Tenant
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <div className="bg-white border border-zinc-100 rounded-xl p-5">
          <p className="body-font text-xs font-semibold text-zinc-500 mb-3 uppercase tracking-wider">Register Tenant</p>
          {saveError && <p className="body-font text-xs text-rose-600 mb-3">{saveError}</p>}

          {/* Logo upload */}
          <div className="mb-4 flex items-center gap-4">
            <div className="shrink-0">
              {logoPreview ? (
                <div className="relative h-14 w-14">
                  <img src={logoPreview} alt="Logo preview" className="h-14 w-14 rounded-xl object-cover border border-zinc-200" />
                  <button
                    onClick={clearLogo}
                    className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-zinc-700 text-white flex items-center justify-center"
                  >
                    <X size={8} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => logoInputRef.current?.click()}
                  className="h-14 w-14 rounded-xl border-2 border-dashed border-zinc-200 flex flex-col items-center justify-center gap-1 hover:border-zinc-300 transition-colors"
                >
                  <Upload size={13} className="text-zinc-300" />
                  <span className="body-font text-[9px] text-zinc-400">Logo</span>
                </button>
              )}
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleLogoChange}
              />
            </div>
            <p className="body-font text-[11px] text-zinc-400 leading-relaxed">
              Upload a square logo (PNG, JPG, SVG).<br />Recommended: 256×256px or larger.
            </p>
          </div>

          {/* Row 1 — identity */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="body-font text-xs text-zinc-400">School Name</label>
              <input
                value={form.name}
                onChange={(e) => {
                  const n = e.target.value;
                  setForm({ ...form, name: n, slug: n.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "") });
                }}
                placeholder="Institution Name"
                className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
              />
            </div>
            <div>
              <label className="body-font text-xs text-zinc-400">Slug</label>
              <input
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })}
                placeholder="institution-name"
                className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400 font-mono"
              />
            </div>
            <div>
              <label className="body-font text-xs text-zinc-400">Admin Email <span className="text-zinc-300">(optional)</span></label>
              <input
                value={form.adminEmail}
                onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
                placeholder="admin@school.com"
                className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
              />
            </div>
          </div>

          {/* School operations */} 
          <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50/50 p-4">
            <div className="mb-3 flex items-start justify-between gap-4">
              <div>
                <p className="body-font text-xs font-semibold text-[#1A1020]">
                  School operating schedule
                </p>
                <p className="mt-0.5 body-font text-[10px] text-zinc-400">
                  Used for attendance cutoffs and late arrivals.
                </p>
              </div>
              <Clock3 size={15} className="text-[#427AB5]" />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="body-font text-[11px] font-medium text-zinc-500">
                <span className="flex items-center gap-1">
                  <Clock3 size={10} /> Start time
                </span>
                <input
                  type="time"
                  value={form.attendanceStartTime}
                  onChange={(event) =>
                    setForm({ ...form, attendanceStartTime: event.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 body-font text-xs outline-none focus:border-zinc-400"
                />
              </label>
              <label className="body-font text-[11px] font-medium text-zinc-500">
                <span className="flex items-center gap-1">
                  <Clock3 size={10} /> End time
                </span>
                <input
                  type="time"
                  value={form.attendanceEndTime}
                  onChange={(event) =>
                    setForm({ ...form, attendanceEndTime: event.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 body-font text-xs outline-none focus:border-zinc-400"
                />
              </label>
              <label className="body-font text-[11px] font-medium text-zinc-500">
                <span className="flex items-center gap-1">
                  <Globe2 size={10} /> Timezone
                </span>
                <input
                  list="studio-tenant-timezones"
                  value={form.timezone}
                  onChange={(event) =>
                    setForm({ ...form, timezone: event.target.value })
                  }
                  placeholder="Africa/Kigali"
                  className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 body-font text-xs outline-none focus:border-zinc-400"
                />
                <datalist id="studio-tenant-timezones">
                  {COMMON_TIMEZONES.map((timezone) => (
                    <option key={timezone} value={timezone} />
                  ))}
                </datalist>
              </label>
            </div>
            <div className="mt-3">
              <p className="mb-2 flex items-center gap-1 body-font text-[11px] font-medium text-zinc-500">
                <CalendarDays size={10} /> School days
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
                  const selected = form.schoolDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          schoolDays: selected
                            ? form.schoolDays.filter((item) => item !== day)
                            : [...form.schoolDays, day],
                        })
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

          {/* Row 2 — billing */}
          <div className="grid grid-cols-3 gap-3 mt-3 pt-3 border-t border-zinc-100">
            <div>
              <label className="body-font text-xs text-zinc-400">Billing Plan</label>
              <select
                value={form.plan}
                onChange={(e) => setForm({ ...form, plan: e.target.value })}
                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
              >
                <option value="FREE">Free</option>
                <option value="BASIC">Basic</option>
                <option value="PREMIUM">Premium</option>
                <option value="ENTERPRISE">Enterprise</option>
              </select>
            </div>
            <div>
              <label className="body-font text-xs text-zinc-400">Trial Period <span className="text-zinc-300">(days)</span></label>
              <input
                type="number"
                min="0"
                max="365"
                value={form.trialDays}
                onChange={(e) => setForm({ ...form, trialDays: e.target.value })}
                placeholder="30"
                className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 body-font text-xs outline-none focus:border-zinc-400"
              />
            </div>
            <div className="flex items-end pb-0.5">
              <p className="body-font text-[10px] text-zinc-400 leading-relaxed">
                Trial starts immediately. Subscription activates after the trial period ends.
              </p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button disabled={isSaving} onClick={handleCreate} className="rounded-lg bg-[#427AB5] px-3 py-1.5 body-font text-xs font-semibold text-white disabled:opacity-60">
              {isSaving ? "Creating…" : "Create Tenant"}
            </button>
            <button onClick={resetCreate} className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs text-zinc-500 hover:bg-zinc-50">Cancel</button>
          </div>
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-300" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tenants…"
          className="w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-4 py-2 body-font text-sm outline-none focus:border-zinc-300"
        />
      </div>

      {/* Table */}
      <div className="bg-white border border-zinc-100 rounded-xl overflow-hidden">
        {isLoading ? (
          <TableSkeleton columns={6} />
        ) : filtered.length === 0 ? (
          <div className="py-14 text-center">
            <Building2 size={28} className="mx-auto text-zinc-200 mb-3" />
            <p className="body-font text-sm text-zinc-400">No tenants found.</p>
          </div>
        ) : (
          <table className="w-full body-font text-sm text-left">
            <thead>
              <tr className="border-b border-zinc-100">
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">School</th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">Plan</th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">Users</th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">Status</th>
                <th className="px-4 py-3 text-xs font-medium text-zinc-400">Created</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => {
                const sc = STATUS_CONFIG[t.status] ?? STATUS_CONFIG.TRIAL;
                const plan = t.studioSubscription?.plan;
                // A manual suspension is a deliberate lockout and must always
                // be visible, regardless of what plan/status is set — showing
                // "Active" for a suspended tenant would hide that they're
                // actually blocked. Otherwise, reflect exactly what's set on
                // StudioSubscription (what admins directly edit), not the
                // background computed engine.
                const effectiveSubStatus = t.suspendedManually ? "SUSPENDED" : t.studioSubscription?.status;
                const subStatusCfg = effectiveSubStatus ? SUB_STATUS_CONFIG[effectiveSubStatus] : undefined;
                return (
                  <tr key={t.id} className="border-t border-zinc-50 hover:bg-zinc-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {t.logo ? (
                          <img
                            src={t.logo}
                            alt={t.name}
                            className="h-7 w-7 rounded-lg object-cover shrink-0 border border-zinc-100"
                          />
                        ) : (
                          <div
                            className="h-7 w-7 rounded-lg shrink-0 flex items-center justify-center text-white text-[11px] font-bold"
                            style={{ backgroundColor: t.brandColor ?? "#0F0A18" }}
                          >
                            {t.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p className="text-xs font-semibold text-[#1A1020]">{t.name}</p>
                          <p className="text-[10px] text-zinc-400 font-mono mt-0.5">{t.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {plan ? (
                        <div className="flex flex-col gap-0.5">
                          <span className="body-font text-xs font-semibold text-[#1A1020]">{plan}</span>
                          {subStatusCfg && (
                            <span className={`inline-block w-fit rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${subStatusCfg.bg} ${subStatusCfg.text}`}>
                              {subStatusCfg.label}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="body-font text-xs text-zinc-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500">
                      {t._count ? `${t._count.users} users` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${sc.bg} ${sc.text}`}>
                        {t.status.charAt(0) + t.status.slice(1).toLowerCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-zinc-400">
                      {new Date(t.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={`/studio/tenants/${t.id}`}
                        className="inline-flex items-center gap-0.5 body-font text-[11px] font-medium text-zinc-400 hover:text-[#1A1020] transition-colors"
                      >
                        Manage <ChevronRight size={11} />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
