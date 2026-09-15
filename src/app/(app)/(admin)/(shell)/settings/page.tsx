"use client";

import { useRef, useState } from "react";
import { Camera, Pencil, Save, AtSign, Mail, Phone, User, X } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { AuthUser } from "@/types/auth";

const inputCls =
  "w-full body-font text-sm text-[#1A1020] bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#427AB5]/20 focus:border-[#427AB5] transition-colors";

function Field({ label, icon: Icon, children }: { label: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div>
      <label className="flex items-center gap-1.5 body-font text-xs font-medium text-zinc-500 mb-1.5">
        <Icon size={11} className="text-zinc-300" />
        {label}
      </label>
      {children}
    </div>
  );
}

function Card({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-zinc-100 overflow-hidden">
      <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-zinc-50">
        <div>
          <h2 className="body-font text-sm font-semibold text-[#1A1020]">{title}</h2>
          <p className="body-font text-xs text-zinc-400 mt-0.5">{subtitle}</p>
        </div>
        {action}
      </div>
      <div className="px-6 py-5">{children}</div>
    </div>
  );
}

function ReadField({
  label,
  icon: Icon,
  value,
  mono,
}: {
  label: string;
  icon: React.ElementType;
  value?: string | null;
  mono?: boolean;
}) {
  return (
    <div>
      <label className="flex items-center gap-1.5 body-font text-xs font-medium text-zinc-500 mb-1.5">
        <Icon size={11} className="text-zinc-300" />
        {label}
      </label>
      <p
        className={`body-font text-sm text-[#1A1020] ${mono ? "font-mono" : ""}`}
      >
        {value || <span className="text-zinc-300">—</span>}
      </p>
    </div>
  );
}

export default function AdminSettingsPage() {
  const { user, setUser } = useAuth();

  /* ── Profile state ── */
  const [profile, setProfile] = useState({
    name: user?.name ?? "",
    username: user?.username ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);
  // Personal details are read-only until the user explicitly starts editing.
  const [editing, setEditing] = useState(false);

  function startEditing() {
    setProfile({
      name: user?.name ?? "",
      username: user?.username ?? "",
      email: user?.email ?? "",
      phone: user?.phone ?? "",
    });
    setProfileMsg(null);
    setEditing(true);
  }

  function cancelEditing() {
    setProfile({
      name: user?.name ?? "",
      username: user?.username ?? "",
      email: user?.email ?? "",
      phone: user?.phone ?? "",
    });
    setAvatarFile(null);
    setAvatarPreview(null);
    setProfileMsg(null);
    setEditing(false);
  }

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  async function handleProfileSave() {
    setProfileSaving(true);
    setProfileMsg(null);
    try {
      const fd = new FormData();
      if (profile.name) fd.append("name", profile.name);
      if (profile.username) fd.append("username", profile.username);
      fd.append("email", profile.email);
      fd.append("phone", profile.phone);
      if (avatarFile) fd.append("avatarFile", avatarFile);

      const res = await api.patch<AuthUser>("/auth/profile", fd);
      setUser(res.data);
      setAvatarFile(null);
      setAvatarPreview(null);
      setEditing(false);
      setProfileMsg({ ok: true, text: "Profile saved." });
    } catch (e: any) {
      setProfileMsg({ ok: false, text: e?.message ?? "Failed to save profile." });
    } finally {
      setProfileSaving(false);
    }
  }

  const currentAvatar = avatarPreview ?? user?.avatar;
  const initials = (user?.name ?? "A").split(" ").slice(0, 2).map(n => n[0]?.toUpperCase() ?? "").join("");

  return (
    <div className="p-6 max-w-2xl space-y-5">
      {/* Page header */}
      <div>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">Account Settings</h1>
        <p className="body-font text-sm text-zinc-400 mt-0.5">Manage your profile and security settings.</p>
      </div>

      {/* Profile card */}
      <Card
        title="Profile"
        subtitle="Your name, username, contact info, and profile photo."
        action={
          !editing ? (
            <button
              onClick={startEditing}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors"
            >
              <Pencil size={12} /> Edit profile
            </button>
          ) : null
        }
      >
        <div className="space-y-5">
          {/* Avatar */}
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              {currentAvatar ? (
                <img src={currentAvatar} alt={user?.name} className="h-16 w-16 rounded-full object-cover border-2 border-zinc-100" />
              ) : (
                <div className="h-16 w-16 rounded-full bg-[#427AB5] flex items-center justify-center text-white text-xl font-bold">
                  {initials}
                </div>
              )}
              {editing && (
                <button
                  onClick={() => avatarInputRef.current?.click()}
                  className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-white border border-zinc-200 shadow flex items-center justify-center hover:bg-zinc-50 transition-colors"
                >
                  <Camera size={11} className="text-zinc-500" />
                </button>
              )}
              <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </div>
            <div>
              <p className="body-font text-sm font-semibold text-[#1A1020]">{user?.name}</p>
              <p className="body-font text-xs text-zinc-400 mt-0.5">@{user?.username}</p>
              {editing && avatarFile && <p className="body-font text-[11px] text-[#427AB5] mt-1">{avatarFile.name} — save to apply</p>}
            </div>
          </div>

          {/* Fields */}
          {editing ? (
            <div className="grid grid-cols-2 gap-4">
              <Field label="Full Name" icon={User}>
                <input className={inputCls} value={profile.name}
                  onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
                  placeholder="Your full name" />
              </Field>
              <Field label="Username" icon={AtSign}>
                <input className={`${inputCls} font-mono`} value={profile.username}
                  onChange={e => setProfile(p => ({ ...p, username: e.target.value }))}
                  placeholder="username" />
              </Field>
              <Field label="Email" icon={Mail}>
                <input type="email" className={inputCls} value={profile.email}
                  onChange={e => setProfile(p => ({ ...p, email: e.target.value }))}
                  placeholder="you@school.edu" />
              </Field>
              <Field label="Phone" icon={Phone}>
                <input className={inputCls} value={profile.phone}
                  onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))}
                  placeholder="+1 555 000 0000" />
              </Field>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <ReadField label="Full Name" icon={User} value={user?.name} />
              <ReadField label="Username" icon={AtSign} value={user?.username} mono />
              <ReadField label="Email" icon={Mail} value={user?.email} />
              <ReadField label="Phone" icon={Phone} value={user?.phone} />
            </div>
          )}

          {profileMsg && (
            <p className={`body-font text-xs ${profileMsg.ok ? "text-emerald-600" : "text-rose-600"}`}>
              {profileMsg.text}
            </p>
          )}

          {editing && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleProfileSave}
                disabled={profileSaving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1020] px-4 py-2 body-font text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                <Save size={12} />
                {profileSaving ? "Saving…" : "Save changes"}
              </button>
              <button
                onClick={cancelEditing}
                disabled={profileSaving}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50 transition-colors"
              >
                <X size={12} /> Cancel
              </button>
            </div>
          )}
        </div>
      </Card>

    </div>
  );
}
