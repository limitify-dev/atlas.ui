"use client";

import { useRef, useState } from "react";
import { AtSign, Camera, Mail, Pencil, Phone, Save, User, X } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { AuthUser } from "@/types/auth";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";

const inputCls =
  "w-full body-font text-sm text-[#1A1020] bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#427AB5]/20 focus:border-[#427AB5] transition-colors";

function Field({
  label,
  icon: Icon,
  children,
}: {
  label: string;
  icon: React.ElementType;
  children: React.ReactNode;
}) {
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

function DisplayValue({ value, mono }: { value?: string | null; mono?: boolean }) {
  return (
    <p
      className={`body-font text-sm text-[#1A1020] px-3.5 py-2.5 rounded-xl bg-zinc-50/60 border border-transparent ${
        mono ? "font-mono" : ""
      } ${value ? "" : "text-zinc-300"}`}
    >
      {value || "—"}
    </p>
  );
}

export default function AcademicSettingsSketch() {
  const { user, setUser } = useAuth();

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
  const [isEditing, setIsEditing] = useState(false);

  function startEdit() {
    setProfile({
      name: user?.name ?? "",
      username: user?.username ?? "",
      email: user?.email ?? "",
      phone: user?.phone ?? "",
    });
    setProfileMsg(null);
    setIsEditing(true);
  }

  function cancelEdit() {
    setProfile({
      name: user?.name ?? "",
      username: user?.username ?? "",
      email: user?.email ?? "",
      phone: user?.phone ?? "",
    });
    setAvatarFile(null);
    setAvatarPreview(null);
    setProfileMsg(null);
    setIsEditing(false);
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
      setIsEditing(false);
      setProfileMsg({ ok: true, text: "Profile saved." });
    } catch (e: any) {
      setProfileMsg({ ok: false, text: e?.message ?? "Failed to save profile." });
    } finally {
      setProfileSaving(false);
    }
  }

  const currentAvatar = avatarPreview ?? user?.avatar;
  const initials = (user?.name ?? "A")
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Settings"
        subtitle="Manage your profile and security settings."
        breadcrumbs={["Academics", "Settings"]}
      />

      <div className="max-w-2xl space-y-5">
        {/* Profile card */}
        <Card
          title="Profile"
          subtitle="Your name, username, contact info, and profile photo."
          action={
            !isEditing ? (
              <button
                onClick={startEdit}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors"
              >
                <Pencil size={12} /> Edit
              </button>
            ) : null
          }
        >
          <div className="space-y-5">
            {/* Avatar */}
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                {currentAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={currentAvatar}
                    alt={user?.name}
                    className="h-16 w-16 rounded-full object-cover border-2 border-zinc-100"
                  />
                ) : (
                  <div className="h-16 w-16 rounded-full bg-[#427AB5] flex items-center justify-center text-white text-xl font-bold">
                    {initials}
                  </div>
                )}
                {isEditing && (
                  <>
                    <button
                      onClick={() => avatarInputRef.current?.click()}
                      className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-white border border-zinc-200 shadow flex items-center justify-center hover:bg-zinc-50 transition-colors"
                    >
                      <Camera size={11} className="text-zinc-500" />
                    </button>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleAvatarChange}
                    />
                  </>
                )}
              </div>
              <div>
                <p className="body-font text-sm font-semibold text-[#1A1020]">{user?.name}</p>
                <p className="body-font text-xs text-zinc-400 mt-0.5">@{user?.username}</p>
                {avatarFile && (
                  <p className="body-font text-[11px] text-[#427AB5] mt-1">
                    {avatarFile.name} — save to apply
                  </p>
                )}
              </div>
            </div>

            {/* Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Full Name" icon={User}>
                {isEditing ? (
                  <input
                    className={inputCls}
                    value={profile.name}
                    onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Your full name"
                  />
                ) : (
                  <DisplayValue value={user?.name} />
                )}
              </Field>
              <Field label="Username" icon={AtSign}>
                {isEditing ? (
                  <input
                    className={`${inputCls} font-mono`}
                    value={profile.username}
                    onChange={(e) => setProfile((p) => ({ ...p, username: e.target.value }))}
                    placeholder="username"
                  />
                ) : (
                  <DisplayValue value={user?.username} mono />
                )}
              </Field>
              <Field label="Email" icon={Mail}>
                {isEditing ? (
                  <input
                    type="email"
                    className={inputCls}
                    value={profile.email}
                    onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                    placeholder="you@school.edu"
                  />
                ) : (
                  <DisplayValue value={user?.email} />
                )}
              </Field>
              <Field label="Phone" icon={Phone}>
                {isEditing ? (
                  <input
                    className={inputCls}
                    value={profile.phone}
                    onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+250 700 000 000"
                  />
                ) : (
                  <DisplayValue value={user?.phone} />
                )}
              </Field>
            </div>

            {profileMsg && (
              <p className={`body-font text-xs ${profileMsg.ok ? "text-emerald-600" : "text-rose-600"}`}>
                {profileMsg.text}
              </p>
            )}

            {isEditing && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleProfileSave}
                  disabled={profileSaving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A1020] px-4 py-2 body-font text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  <Save size={12} />
                  {profileSaving ? "Saving…" : "Save Profile"}
                </button>
                <button
                  onClick={cancelEdit}
                  disabled={profileSaving}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 py-2 body-font text-xs font-semibold text-zinc-500 hover:bg-zinc-50 disabled:opacity-50 transition-colors"
                >
                  <X size={12} /> Cancel
                </button>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
