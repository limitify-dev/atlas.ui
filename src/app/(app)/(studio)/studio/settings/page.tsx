"use client";

import { useRef, useState } from "react";
import { Camera, Save, Pencil, X, User, AtSign, Mail, Phone } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { AuthUser } from "@/types/auth";

const inputCls =
  "w-full body-font text-sm text-[#1A1020] bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#7BA7D4]/40 focus:border-[#7BA7D4] transition-colors";

const displayCls =
  "w-full body-font text-sm text-[#1A1020] bg-transparent px-0 py-0.5";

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

export default function StudioSettingsPage() {
  const { user, setUser } = useAuth();
  const [editing, setEditing] = useState(false);

  const [profile, setProfile] = useState({
    name: user?.name ?? "",
    username: user?.username ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  function handleCancel() {
    setProfile({
      name: user?.name ?? "",
      username: user?.username ?? "",
      email: user?.email ?? "",
      phone: user?.phone ?? "",
    });
    setAvatarFile(null);
    setAvatarPreview(null);
    setMsg(null);
    setEditing(false);
  }

  async function handleSave() {
    setSaving(true);
    setMsg(null);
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
      setMsg({ ok: true, text: "Profile updated successfully." });
      setEditing(false);
    } catch (e: any) {
      setMsg({ ok: false, text: e?.message ?? "Failed to update profile." });
    } finally {
      setSaving(false);
    }
  }

  const currentAvatar = avatarPreview ?? user?.avatar;
  const initials = (user?.name ?? "S").charAt(0).toUpperCase();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">Settings</h1>
        <p className="body-font text-sm text-zinc-400 mt-0.5">Manage your profile and account details.</p>
      </div>

      <div className="bg-white border border-zinc-100 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
          <h2 className="body-font text-xs font-semibold text-zinc-600 uppercase tracking-wider">Profile</h2>
          {!editing ? (
            <button
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors"
            >
              <Pencil size={11} /> Edit
            </button>
          ) : (
            <button
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-500 hover:bg-zinc-50 transition-colors"
            >
              <X size={11} /> Cancel
            </button>
          )}
        </div>

        <div className="px-6 py-5 space-y-5">
          {/* Avatar */}
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              {currentAvatar ? (
                <img
                  src={currentAvatar}
                  alt={user?.name}
                  className="h-16 w-16 rounded-full object-cover border-2 border-zinc-100"
                />
              ) : (
                <div className="h-16 w-16 rounded-full bg-[#1A1020] flex items-center justify-center text-white text-xl font-bold border-2 border-zinc-100">
                  {initials}
                </div>
              )}
              {editing && (
                <button
                  onClick={() => avatarInputRef.current?.click()}
                  className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-white border border-zinc-200 shadow-sm flex items-center justify-center hover:bg-zinc-50 transition-colors"
                >
                  <Camera size={11} className="text-zinc-500" />
                </button>
              )}
              <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
            </div>
            <div>
              <p className="body-font text-sm font-semibold text-[#1A1020]">{user?.name}</p>
              <p className="body-font text-xs text-zinc-400 mt-0.5">@{user?.username}</p>
              {avatarFile && (
                <p className="body-font text-[11px] text-blue-600 mt-1">{avatarFile.name} — save to apply</p>
              )}
            </div>
          </div>

          {/* Fields */}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Full Name" icon={User}>
              {editing ? (
                <input className={inputCls} value={profile.name}
                  onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
                  placeholder="Your full name" />
              ) : (
                <p className={displayCls}>{profile.name || <span className="text-zinc-300">—</span>}</p>
              )}
            </Field>
            <Field label="Username" icon={AtSign}>
              {editing ? (
                <input className={`${inputCls} font-mono`} value={profile.username}
                  onChange={e => setProfile(p => ({ ...p, username: e.target.value }))}
                  placeholder="username" />
              ) : (
                <p className={`${displayCls} font-mono`}>{profile.username || <span className="text-zinc-300">—</span>}</p>
              )}
            </Field>
            <Field label="Email" icon={Mail}>
              {editing ? (
                <input type="email" className={inputCls} value={profile.email}
                  onChange={e => setProfile(p => ({ ...p, email: e.target.value }))}
                  placeholder="you@example.com" />
              ) : (
                <p className={displayCls}>{profile.email || <span className="text-zinc-300">—</span>}</p>
              )}
            </Field>
            <Field label="Phone" icon={Phone}>
              {editing ? (
                <input className={inputCls} value={profile.phone}
                  onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))}
                  placeholder="+1 555 000 0000" />
              ) : (
                <p className={displayCls}>{profile.phone || <span className="text-zinc-300">—</span>}</p>
              )}
            </Field>
          </div>

          {msg && (
            <p className={`body-font text-xs ${msg.ok ? "text-emerald-600" : "text-rose-600"}`}>
              {msg.text}
            </p>
          )}

          {editing && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F0A18] px-4 py-2 body-font text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              <Save size={12} />
              {saving ? "Saving…" : "Save Profile"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
