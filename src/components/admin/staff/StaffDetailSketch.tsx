"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft, CheckCircle2, Eye, MinusCircle, ShieldCheck,
  LayoutDashboard, Users, GraduationCap, Briefcase, DollarSign,
  BookOpen, CalendarCheck, BarChart2, Settings as SettingsIcon,
  Mail, Phone, Calendar, Building2, FileText, Upload, ChevronDown,
  Pencil, X, Save, Trash2, Camera, AlertTriangle,
} from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import SketchCard from "@/components/admin/common/SketchCard";
import SketchPill from "@/components/admin/common/SketchPill";

// ─── Types ────────────────────────────────────────────────────────────────────

interface StaffMember {
  id: string;
  firstName: string;
  lastName: string;
  department?: string;
  staffRole?: string;
  photoUrl?: string;
  joiningDate?: string;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    role: string;
    status: string;
    avatar?: string;
  };
}

type PermRole = "Admin" | "Academic" | "Finance" | "Library" | "Medical" | "Operations";
type AccessLevel = "full" | "read" | "none";
type OverrideValue = AccessLevel | "role-default";

const MODULES = [
  "Dashboard", "Students", "Teachers", "Staff",
  "Finance", "Library", "Attendance", "Reports", "Settings",
] as const;
type Module = (typeof MODULES)[number];

const MODULE_COLORS: Record<Module, string> = {
  Dashboard: "#406AAF", Students: "#427AB5", Teachers: "#427AB5",
  Staff: "#406AAF", Finance: "#427AB5", Library: "#406AAF",
  Attendance: "#F7DD7D", Reports: "#F7DD7D", Settings: "#888",
};

const ROLE_PERMISSIONS: Record<PermRole, { color: string; description: string; access: Record<Module, AccessLevel> }> = {
  Admin:      { color: "#406AAF", description: "Unrestricted system access — manages users, roles, and settings.",     access: { Dashboard:"full",  Students:"full",  Teachers:"full",  Staff:"full",  Finance:"full",  Library:"full",  Attendance:"full",  Reports:"full",  Settings:"full"  } },
  Academic:   { color: "#427AB5", description: "Academic operations — students, classes, attendance, and grades.",      access: { Dashboard:"read",  Students:"full",  Teachers:"read",  Staff:"none", Finance:"none",  Library:"read",  Attendance:"full",  Reports:"read",  Settings:"none"  } },
  Finance:    { color: "#2E8C6A", description: "Fee collection, payments, and financial reporting.",                    access: { Dashboard:"read",  Students:"read",  Teachers:"none",  Staff:"none", Finance:"full",  Library:"none",  Attendance:"none",  Reports:"full",  Settings:"none"  } },
  Library:    { color: "#7C3AED", description: "Book inventory and student borrowing management.",                      access: { Dashboard:"read",  Students:"read",  Teachers:"none",  Staff:"none", Finance:"none",  Library:"full",  Attendance:"none",  Reports:"read",  Settings:"none"  } },
  Medical:    { color: "#B45309", description: "Student health records and medical notes.",                             access: { Dashboard:"read",  Students:"read",  Teachers:"none",  Staff:"none", Finance:"none",  Library:"none",  Attendance:"read",  Reports:"read",  Settings:"none"  } },
  Operations: { color: "#6B7280", description: "General staff with read-only access to the dashboard.",                access: { Dashboard:"read",  Students:"none",  Teachers:"none",  Staff:"none", Finance:"none",  Library:"none",  Attendance:"none",  Reports:"none",  Settings:"none"  } },
};

const PERM_ROLES: PermRole[] = ["Admin", "Academic", "Finance", "Library", "Medical", "Operations"];

// Map API staffRole string → PermRole display
function toPermRole(staffRole?: string): PermRole {
  const r = (staffRole ?? "").toLowerCase();
  if (r === "admin")      return "Admin";
  if (r === "academic" || r === "discipline") return "Academic";
  if (r === "finance")    return "Finance";
  if (r === "library")    return "Library";
  if (r === "medical")    return "Medical";
  return "Operations";
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fullName(s: StaffMember) {
  return `${s.firstName} ${s.lastName}`;
}
function initials(name: string) {
  return name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
}
function fmtDate(d?: string) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
}
function toDateInput(d?: string) {
  if (!d) return "";
  return new Date(d).toISOString().split("T")[0];
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ModuleIcon({ module }: { module: Module }) {
  const color = MODULE_COLORS[module];
  const p = { size: 13, style: { color } };
  switch (module) {
    case "Dashboard":  return <LayoutDashboard {...p} />;
    case "Students":   return <Users {...p} />;
    case "Teachers":   return <GraduationCap {...p} />;
    case "Staff":      return <Briefcase {...p} />;
    case "Finance":    return <DollarSign {...p} />;
    case "Library":    return <BookOpen {...p} />;
    case "Attendance": return <CalendarCheck {...p} />;
    case "Reports":    return <BarChart2 {...p} />;
    case "Settings":   return <SettingsIcon {...p} />;
  }
}

function AccessCell({ level }: { level: AccessLevel }) {
  if (level === "full") return (
    <div className="flex flex-col items-center gap-0.5">
      <CheckCircle2 size={14} className="text-emerald-500" />
      <span className="body-font text-[10px] text-emerald-500">Full</span>
    </div>
  );
  if (level === "read") return (
    <div className="flex flex-col items-center gap-0.5">
      <Eye size={14} className="text-amber-400" />
      <span className="body-font text-[10px] text-amber-400">Read</span>
    </div>
  );
  return <MinusCircle size={14} className="text-zinc-200 mx-auto" />;
}

// ─── Edit drawer ──────────────────────────────────────────────────────────────

function EditDrawer({
  member,
  onClose,
  onSaved,
}: {
  member: StaffMember;
  onClose: () => void;
  onSaved: (updated: StaffMember) => void;
}) {
  const [form, setForm] = useState({
    firstName: member.firstName,
    lastName: member.lastName,
    department: member.department ?? "",
    staffRole: member.staffRole ?? "operations",
    joiningDate: toDateInput(member.joiningDate),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  function set(f: keyof typeof form, v: string) { setForm(p => ({ ...p, [f]: v })); }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) { setError("Name is required."); return; }
    setSaving(true); setError(null);
    try {
      // Update staff profile
      const res = await api.patch<StaffMember>(`/staff/${member.id}`, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        department: form.department.trim() || undefined,
        staffRole: form.staffRole,
        joiningDate: form.joiningDate || undefined,
      });

      // Upload photo if selected (via users avatar endpoint)
      if (photoFile && member.user?.id) {
        const fd = new FormData();
        fd.append("avatar", photoFile);
        await api.patch(`/users/${member.user.id}/avatar`, fd).catch(() => {});
      }

      onSaved({ ...res.data, user: member.user });
      onClose();
    } catch (e: any) {
      setError(e?.message ?? "Failed to save changes.");
    } finally {
      setSaving(false);
    }
  }

  const inputCls = "w-full body-font text-sm text-[#1A1020] bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 focus:outline-none focus:border-[#406AAF] transition-colors";

  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl z-50 flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
          <h2 className="atlas-font text-base font-black text-[#1A1020] tracking-tight">Edit Staff Profile</h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-700 transition-colors"><X size={16} /></button>
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto flex flex-col">
          <div className="flex-1 px-5 py-5 space-y-4">

            {/* Photo */}
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                {(photoPreview ?? member.photoUrl ?? member.user?.avatar) ? (
                  <img src={photoPreview ?? member.photoUrl ?? member.user?.avatar}
                    className="h-14 w-14 rounded-full object-cover border-2 border-zinc-100" alt={fullName(member)} />
                ) : (
                  <div className="h-14 w-14 rounded-full bg-[#406AAF] flex items-center justify-center text-white text-base font-bold">
                    {initials(fullName(member))}
                  </div>
                )}
                <button type="button" onClick={() => photoRef.current?.click()}
                  className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-white border border-zinc-200 flex items-center justify-center shadow">
                  <Camera size={10} className="text-zinc-500" />
                </button>
                <input ref={photoRef} type="file" accept="image/*" className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) { setPhotoFile(f); setPhotoPreview(URL.createObjectURL(f)); } }} />
              </div>
              <div>
                <p className="body-font text-xs font-semibold text-[#1A1020]">{fullName(member)}</p>
                <p className="body-font text-[11px] text-zinc-400 mt-0.5">{member.user?.email ?? "—"}</p>
                {photoFile && <p className="body-font text-[10px] text-[#406AAF] mt-1">{photoFile.name}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="body-font text-xs font-medium text-zinc-500 block mb-1">First Name</label>
                <input className={inputCls} value={form.firstName} onChange={e => set("firstName", e.target.value)} />
              </div>
              <div>
                <label className="body-font text-xs font-medium text-zinc-500 block mb-1">Last Name</label>
                <input className={inputCls} value={form.lastName} onChange={e => set("lastName", e.target.value)} />
              </div>
            </div>

            <div>
              <label className="body-font text-xs font-medium text-zinc-500 block mb-1">Department</label>
              <input className={inputCls} placeholder="e.g. Sciences" value={form.department}
                onChange={e => set("department", e.target.value)} />
            </div>

            <div>
              <label className="body-font text-xs font-medium text-zinc-500 block mb-1">Role</label>
              <select className={inputCls} value={form.staffRole} onChange={e => set("staffRole", e.target.value)}>
                {[["admin","Admin"],["academic","Academic"],["finance","Finance"],
                  ["library","Library"],["medical","Medical"],["operations","Operations"]].map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="body-font text-xs font-medium text-zinc-500 block mb-1">Joining Date</label>
              <input type="date" className={inputCls} value={form.joiningDate} onChange={e => set("joiningDate", e.target.value)} />
            </div>

            {error && <p className="body-font text-xs text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">{error}</p>}
          </div>

          <div className="px-5 py-4 border-t border-zinc-100 flex gap-2">
            <button type="button" onClick={onClose}
              className="flex-1 body-font text-sm font-medium text-zinc-600 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-xl py-2 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 inline-flex items-center justify-center gap-1.5 body-font text-sm font-semibold text-white bg-[#1A1020] hover:opacity-90 rounded-xl py-2 transition-opacity disabled:opacity-50">
              <Save size={13} /> {saving ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

// ─── Sidebar bio ──────────────────────────────────────────────────────────────

function StaffBio({
  member,
  onEdit,
  onStatusToggle,
  onDelete,
  actionLoading,
}: {
  member: StaffMember;
  onEdit: () => void;
  onStatusToggle: () => void;
  onDelete: () => void;
  actionLoading: boolean;
}) {
  const permRole = toPermRole(member.staffRole);
  const roleConf = ROLE_PERMISSIONS[permRole];
  const isActive = member.user?.status === "ACTIVE";
  const photo = member.photoUrl ?? member.user?.avatar;

  return (
    <SketchCard className="bg-white border border-zinc-200/70">
      <div className="flex flex-col items-center text-center pb-5 border-b border-zinc-100">
        {photo ? (
          <img src={photo} alt={fullName(member)}
            className="h-20 w-20 rounded-2xl object-cover border border-zinc-200 mb-3" />
        ) : (
          <div className="h-20 w-20 rounded-2xl bg-[#EEF4FB] flex items-center justify-center mb-3">
            <span className="atlas-font text-2xl font-black text-[#406AAF]">{initials(fullName(member))}</span>
          </div>
        )}
        <h2 className="atlas-font text-xl font-black text-[#1A1020] leading-tight">{fullName(member)}</h2>
        <p className="body-font text-sm text-zinc-500 mt-0.5">{member.staffRole ?? "Staff"}</p>
        <div className="flex items-center gap-2 mt-3 flex-wrap justify-center">
          <SketchPill tone={isActive ? "good" : "neutral"}>{isActive ? "Active" : (member.user?.status ?? "Inactive")}</SketchPill>
          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 body-font text-xs font-medium"
            style={{ backgroundColor: `${roleConf.color}18`, color: roleConf.color }}>
            <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: roleConf.color }} />
            {permRole}
          </span>
        </div>
      </div>

      <div className="pt-4 space-y-3">
        {[
          { Icon: Building2, label: "Department", value: member.department ?? "—" },
          { Icon: Mail,      label: "Email",      value: member.user?.email ?? "—" },
          { Icon: Phone,     label: "Phone",      value: member.user?.phone ?? "—" },
          { Icon: Calendar,  label: "Joined",     value: fmtDate(member.joiningDate) },
        ].map(({ Icon, label, value }) => (
          <div key={label} className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-zinc-50 flex items-center justify-center shrink-0">
              <Icon size={12} className="text-zinc-400" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="body-font text-[10px] text-zinc-400">{label}</p>
              <p className="body-font text-xs font-medium text-[#1A1020] truncate">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 pt-4 border-t border-zinc-100 space-y-2">
        <button onClick={onEdit}
          className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#1A1020] py-2.5 body-font text-xs font-semibold text-white hover:opacity-80 transition-opacity">
          <Pencil size={12} /> Edit Profile
        </button>
        <button
          onClick={onStatusToggle}
          disabled={actionLoading}
          className={`w-full rounded-xl border py-2.5 body-font text-xs font-semibold transition-colors disabled:opacity-50 ${
            isActive
              ? "border-amber-200 text-amber-600 hover:bg-amber-50"
              : "border-emerald-200 text-emerald-600 hover:bg-emerald-50"
          }`}
        >
          {isActive ? "Deactivate" : "Activate"}
        </button>
        <button
          onClick={onDelete}
          disabled={actionLoading}
          className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 py-2.5 body-font text-xs font-semibold text-rose-500 hover:bg-rose-50 transition-colors disabled:opacity-50">
          <Trash2 size={12} /> Remove Staff
        </button>
      </div>
    </SketchCard>
  );
}

// ─── Profile tab ──────────────────────────────────────────────────────────────

function ProfileTab({ member }: { member: StaffMember }) {
  const permRole = toPermRole(member.staffRole);
  const roleConf = ROLE_PERMISSIONS[permRole];
  const joined = member.joiningDate ? new Date(member.joiningDate) : null;
  const yrs = joined ? new Date().getFullYear() - joined.getFullYear() : 0;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Years of Service", value: `${yrs} yr${yrs !== 1 ? "s" : ""}`, color: "#406AAF" },
          { label: "Department",       value: member.department ?? "—",             color: "#427AB5" },
          { label: "Status",           value: member.user?.status ?? "—",           color: "#406AAF" },
        ].map(s => (
          <div key={s.label} className="rounded-2xl bg-white border border-zinc-200/70 p-4">
            <div className="flex items-center gap-1.5 mb-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
              <p className="body-font text-xs text-zinc-400">{s.label}</p>
            </div>
            <p className="atlas-font text-xl font-black text-[#1A1020]">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SketchCard className="bg-white border border-zinc-200/70">
          <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020] mb-4">Employment Details</h3>
          <div className="space-y-4">
            {[
              { Icon: ShieldCheck, label: "Staff ID",     value: member.id,                   colored: false },
              { Icon: Briefcase,   label: "Role",         value: member.staffRole ?? "—",      colored: false },
              { Icon: Building2,   label: "Department",   value: member.department ?? "—",     colored: false },
              { Icon: Calendar,    label: "Joining Date", value: fmtDate(member.joiningDate),  colored: false },
              { Icon: ShieldCheck, label: "System Role",  value: permRole,                     colored: true  },
            ].map(({ Icon, label, value, colored }) => (
              <div key={label} className="flex items-center justify-between gap-3 body-font text-sm">
                <div className="flex items-center gap-2 text-zinc-400 shrink-0">
                  <Icon size={13} /><span className="text-xs">{label}</span>
                </div>
                {colored ? (
                  <span className="text-xs font-semibold" style={{ color: roleConf.color }}>{value}</span>
                ) : (
                  <span className="text-xs font-medium text-[#1A1020]">{value}</span>
                )}
              </div>
            ))}
          </div>
        </SketchCard>

        <SketchCard className="bg-white border border-zinc-200/70">
          <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020] mb-4">Contact Details</h3>
          <div className="space-y-4">
            {[
              { Icon: Mail,  label: "Email", value: member.user?.email ?? "—" },
              { Icon: Phone, label: "Phone", value: member.user?.phone ?? "—" },
            ].map(({ Icon, label, value }) => (
              <div key={label} className="flex items-start justify-between gap-3 body-font text-sm">
                <div className="flex items-center gap-2 text-zinc-400 shrink-0">
                  <Icon size={13} /><span className="text-xs">{label}</span>
                </div>
                <span className="text-xs font-medium text-[#1A1020] text-right">{value}</span>
              </div>
            ))}
          </div>
        </SketchCard>
      </div>
    </div>
  );
}

// ─── Permissions tab ──────────────────────────────────────────────────────────

function PermissionsTab({ member, onRoleSaved }: { member: StaffMember; onRoleSaved: (role: string) => void }) {
  const [selectedRole, setSelectedRole] = useState<PermRole>(toPermRole(member.staffRole));
  const [overrides, setOverrides] = useState<Partial<Record<Module, AccessLevel>>>({});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const roleConf = ROLE_PERMISSIONS[selectedRole];
  const fullCount = Object.values(roleConf.access).filter(v => v === "full").length;
  const readCount = Object.values(roleConf.access).filter(v => v === "read").length;

  function applyOverride(mod: Module, val: OverrideValue) {
    setDirty(true);
    setOverrides(prev => {
      const next = { ...prev };
      if (val === "role-default") delete next[mod]; else next[mod] = val;
      return next;
    });
  }

  function getEffective(mod: Module): AccessLevel {
    return overrides[mod] ?? roleConf.access[mod];
  }

  function reset() { setSelectedRole(toPermRole(member.staffRole)); setOverrides({}); setDirty(false); setMsg(null); }

  async function save() {
    setSaving(true); setMsg(null);
    try {
      await api.patch(`/staff/${member.id}`, { staffRole: selectedRole.toLowerCase() });
      onRoleSaved(selectedRole.toLowerCase());
      setDirty(false);
      setMsg({ ok: true, text: "Permissions saved." });
    } catch (e: any) {
      setMsg({ ok: false, text: e?.message ?? "Failed to save." });
    } finally { setSaving(false); }
  }

  return (
    <div className="space-y-4">
      <SketchCard className="bg-white border border-zinc-200/70">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="body-font text-xs text-zinc-400 mb-1.5">Assigned Role</p>
            <div className="flex items-center gap-2.5 mb-1.5">
              <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: roleConf.color }} />
              <span className="atlas-font font-black text-[#1A1020] text-lg leading-none">{selectedRole}</span>
              <span className="inline-flex rounded-full px-2.5 py-1 body-font text-xs font-medium"
                style={{ backgroundColor: `${roleConf.color}15`, color: roleConf.color }}>
                {fullCount} full · {readCount} read
              </span>
            </div>
            <p className="body-font text-xs text-zinc-400 max-w-sm leading-relaxed">{roleConf.description}</p>
          </div>
          <div className="relative">
            <select value={selectedRole}
              onChange={e => { setSelectedRole(e.target.value as PermRole); setOverrides({}); setDirty(true); }}
              className="appearance-none body-font text-sm border border-zinc-200 rounded-xl pl-3 pr-8 py-2 text-zinc-600 bg-white outline-none focus:border-[#406AAF] cursor-pointer transition-colors">
              {PERM_ROLES.map(r => <option key={r}>{r}</option>)}
            </select>
            <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
          </div>
        </div>
      </SketchCard>

      <SketchCard className="bg-white border border-zinc-200/70">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">Module Access</h3>
            <p className="body-font text-xs text-zinc-400 mt-0.5">Override role defaults per module.</p>
          </div>
          <div className="flex items-center gap-4 body-font text-xs text-zinc-400">
            <span className="flex items-center gap-1"><CheckCircle2 size={11} className="text-emerald-500" /> Full</span>
            <span className="flex items-center gap-1"><Eye size={11} className="text-amber-400" /> Read</span>
            <span className="flex items-center gap-1"><MinusCircle size={11} className="text-zinc-300" /> None</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full body-font text-sm" style={{ minWidth: "560px" }}>
            <thead>
              <tr className="text-left text-zinc-400">
                {["Module", "Inherited", "Override", "Effective"].map(col => (
                  <th key={col} className={`px-4 py-2.5 font-medium ${col !== "Module" ? "text-center" : ""}`}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MODULES.map(mod => {
                const inherited = roleConf.access[mod];
                const override = overrides[mod];
                const effective = getEffective(mod);
                const isCustom = override !== undefined && override !== inherited;
                return (
                  <tr key={mod} className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${MODULE_COLORS[mod]}15` }}>
                          <ModuleIcon module={mod} />
                        </div>
                        <span className="font-medium text-[#1A1020] text-xs">{mod}</span>
                        {isCustom && <span className="body-font text-[10px] text-amber-500 bg-amber-50 rounded-full px-2 py-0.5">custom</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center"><AccessCell level={inherited} /></td>
                    <td className="px-4 py-3 text-center">
                      <select value={override ?? "role-default"}
                        onChange={e => applyOverride(mod, e.target.value as OverrideValue)}
                        className="body-font text-xs border border-zinc-200 rounded-lg px-2.5 py-1.5 text-zinc-600 bg-white outline-none focus:border-[#406AAF] cursor-pointer">
                        <option value="role-default">— default</option>
                        <option value="full">Full Access</option>
                        <option value="read">Read Only</option>
                        <option value="none">No Access</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-center"><AccessCell level={effective} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {dirty && (
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-100 pt-4">
            {msg && <p className={`body-font text-xs ${msg.ok ? "text-emerald-600" : "text-rose-600"}`}>{msg.text}</p>}
            <div className="flex items-center gap-2 ml-auto">
              <button onClick={reset} className="px-3 py-2 rounded-xl border border-zinc-200 body-font text-xs text-zinc-500 hover:bg-zinc-50">Reset</button>
              <button onClick={save} disabled={saving}
                className="px-4 py-2 rounded-xl bg-[#1A1020] body-font text-xs font-semibold text-white hover:opacity-80 disabled:opacity-50">
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </div>
        )}
        {msg && !dirty && (
          <p className={`mt-3 body-font text-xs ${msg.ok ? "text-emerald-600" : "text-rose-600"}`}>{msg.text}</p>
        )}
      </SketchCard>
    </div>
  );
}

// ─── Documents tab ────────────────────────────────────────────────────────────

function DocumentsTab() {
  return (
    <SketchCard className="bg-white border border-zinc-200/70">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h3 className="atlas-font text-md font-black tracking-tight text-[#1A1020]">Documents</h3>
        <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors">
          <Upload size={13} /> Upload
        </button>
      </div>
      <p className="body-font text-sm text-zinc-400 py-6 text-center">No documents uploaded yet.</p>
    </SketchCard>
  );
}

// ─── Page shell ───────────────────────────────────────────────────────────────

const TABS = ["Profile", "Permissions", "Documents"] as const;
type Tab = (typeof TABS)[number];

export default function StaffDetailSketch({ id }: { id: string }) {
  const router = useRouter();
  const [member, setMember] = useState<StaffMember | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("Profile");
  const [editOpen, setEditOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function load() {
    try {
      const res = await api.get<StaffMember>(`/staff/${id}`);
      setMember(res.data);
    } catch {
      setNotFound(true);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => { load(); }, [id]);

  async function handleStatusToggle() {
    if (!member?.user) return;
    const newStatus = member.user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    setActionLoading(true);
    try {
      await api.patch(`/users/${member.user.id}`, { status: newStatus });
      setMember(m => m ? { ...m, user: { ...m.user!, status: newStatus } } : m);
    } catch { /* silent */ }
    finally { setActionLoading(false); }
  }

  async function handleDelete() {
    if (!member) return;
    setActionLoading(true);
    try {
      await api.delete(`/staff/${member.id}`);
      router.push("/staff");
    } catch { setActionLoading(false); setConfirmDelete(false); }
  }

  if (isLoading) {
    return (
      <div className="p-6 animate-pulse space-y-4">
        <div className="h-6 w-32 bg-zinc-100 rounded-lg" />
        <div className="grid gap-4 xl:grid-cols-[300px_1fr]">
          <div className="h-80 bg-zinc-100 rounded-2xl" />
          <div className="h-80 bg-zinc-100 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (notFound || !member) {
    return (
      <div className="p-6 text-center">
        <AlertTriangle size={32} className="text-rose-400 mx-auto mb-3" />
        <p className="body-font text-sm text-zinc-500">Staff member not found.</p>
        <Link href="/staff" className="body-font text-xs text-[#406AAF] mt-2 inline-block hover:underline">← Back to Staff</Link>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <Link href="/staff"
        className="inline-flex items-center gap-1.5 body-font text-sm text-zinc-400 hover:text-[#1A1020] transition-colors">
        <ChevronLeft size={15} /> Back to Staff
      </Link>

      <div className="grid gap-4 xl:items-start xl:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="min-w-0 xl:sticky xl:top-6 xl:self-start">
          <StaffBio
            member={member}
            onEdit={() => setEditOpen(true)}
            onStatusToggle={handleStatusToggle}
            onDelete={() => setConfirmDelete(true)}
            actionLoading={actionLoading}
          />
        </aside>

        <section className="min-w-0 space-y-4">
          <div className="flex items-center gap-1 bg-zinc-50 border border-zinc-200/70 rounded-2xl p-1 w-fit overflow-x-auto [scrollbar-width:none]">
            {TABS.map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`whitespace-nowrap shrink-0 px-4 py-2 rounded-xl text-sm font-medium body-font transition-all ${
                  activeTab === tab ? "bg-white text-[#1A1020] shadow-sm" : "text-zinc-400 hover:text-zinc-600"
                }`}>
                {tab}
              </button>
            ))}
          </div>

          {activeTab === "Profile"     && <ProfileTab member={member} />}
          {activeTab === "Permissions" && <PermissionsTab member={member} onRoleSaved={role => setMember(m => m ? { ...m, staffRole: role } : m)} />}
          {activeTab === "Documents"   && <DocumentsTab />}
        </section>
      </div>

      {/* Edit drawer */}
      {editOpen && (
        <EditDrawer
          member={member}
          onClose={() => setEditOpen(false)}
          onSaved={updated => setMember(updated)}
        />
      )}

      {/* Delete confirm */}
      {confirmDelete && (
        <>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setConfirmDelete(false)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <div className="bg-white rounded-2xl border border-zinc-100 shadow-xl p-6 w-full max-w-sm">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-xl bg-rose-50 flex items-center justify-center shrink-0">
                  <Trash2 size={18} className="text-rose-500" />
                </div>
                <div>
                  <p className="body-font text-sm font-semibold text-[#1A1020]">Remove Staff Member</p>
                  <p className="body-font text-xs text-zinc-400 mt-0.5">This will delete {fullName(member)}'s staff profile. This cannot be undone.</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setConfirmDelete(false)}
                  className="flex-1 rounded-xl border border-zinc-200 py-2 body-font text-xs font-medium text-zinc-600 hover:bg-zinc-50 transition-colors">
                  Cancel
                </button>
                <button onClick={handleDelete} disabled={actionLoading}
                  className="flex-1 rounded-xl bg-rose-500 py-2 body-font text-xs font-semibold text-white hover:bg-rose-600 disabled:opacity-50 transition-colors">
                  {actionLoading ? "Removing…" : "Yes, Remove"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
