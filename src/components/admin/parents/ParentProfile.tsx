"use client";

import { useEffect, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Mail,
  MessageSquareText,
  Pencil,
  Phone,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { getParentProfile, updateParentContact, type ParentProfile as ParentData } from "@/lib/parents";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";

function formatDate(value?: string | null) {
  if (!value) return "Never";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function initials(firstName: string, lastName: string) {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

function EditContactModal({
  parent,
  onClose,
  onSaved,
}: {
  parent: ParentData;
  onClose: () => void;
  onSaved: (updated: ParentData) => void;
}) {
  const [phone, setPhone] = useState(parent.phone ?? "");
  const [email, setEmail] = useState(parent.email ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const updated = await updateParentContact(parent.id, {
        phone: phone.trim(),
        email: email.trim(),
      });
      onSaved(updated);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="atlas-font text-base font-black text-[#1A1020]">
            Edit contact info
          </h3>
          <button
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
          >
            <X size={15} />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="body-font mb-1 block text-xs font-semibold text-zinc-500">
              Name
            </label>
            <p className="body-font rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-400">
              {parent.firstName} {parent.lastName}
            </p>
          </div>
          <div>
            <label className="body-font mb-1 block text-xs font-semibold text-zinc-500">
              Phone
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1234567890"
              className="body-font w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#2F5FA1]/40 focus:ring-4 focus:ring-[#2F5FA1]/10"
            />
          </div>
          <div>
            <label className="body-font mb-1 block text-xs font-semibold text-zinc-500">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jane.doe@email.com"
              className="body-font w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-[#2F5FA1]/40 focus:ring-4 focus:ring-[#2F5FA1]/10"
            />
          </div>
        </div>

        {error && <p className="body-font mt-3 text-xs text-rose-500">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={onClose}
            disabled={saving}
            className="body-font rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="body-font rounded-xl bg-[#2F5FA1] px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ParentProfile({ parentId }: { parentId: string }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
  const [parent, setParent] = useState<ParentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);

  useEffect(() => {
    getParentProfile(parentId)
      .then(setParent)
      .catch(() => setError("Unable to load this parent profile."))
      .finally(() => setLoading(false));
  }, [parentId]);

  if (loading) {
    return (
      <div className="space-y-4 p-4 sm:p-6">
        <div className="h-6 w-28 animate-pulse rounded bg-zinc-100" />
        <div className="h-56 animate-pulse rounded-2xl bg-zinc-100" />
      </div>
    );
  }

  if (error || !parent) {
    return (
      <div className="space-y-3 p-4 sm:p-6">
        <Link
          href="/parents"
          className="body-font inline-flex items-center gap-1 text-sm text-zinc-500"
        >
          <ChevronLeft size={15} /> Back to Parents
        </Link>
        <p className="body-font text-sm text-rose-500">
          {error ?? "Parent profile not found."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <Link
        href="/parents"
        className="body-font inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-[#1A1020]"
      >
        <ChevronLeft size={15} /> Back to Parents
      </Link>

      <section className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white">
        <div className="flex flex-col gap-5 px-5 py-6 sm:flex-row sm:items-start sm:px-6">
          <span className="atlas-font flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#EEF4FC] text-xl font-black text-[#406AAF]">
            {initials(parent.firstName, parent.lastName)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="body-font text-xs font-semibold uppercase tracking-[0.12em] text-[#427AB5]">
                  Parent profile
                </p>
                <h1 className="atlas-font mt-1 text-2xl font-black tracking-tight text-[#1A1020]">
                  {parent.firstName} {parent.lastName}
                </h1>
                <p className="body-font mt-1 text-sm text-zinc-500">
                  {[parent.relationship, parent.occupation]
                    .filter(Boolean)
                    .join(" · ") || "Parent / guardian"}
                </p>
              </div>
              <span
                className={`body-font rounded-full px-3 py-1 text-xs font-semibold ${
                  parent.status === "ACTIVE"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-zinc-100 text-zinc-500"
                }`}
              >
                {parent.status === "ACTIVE" ? "Active account" : parent.status}
              </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {parent.phone ? (
                <a
                  href={`tel:${parent.phone}`}
                  className="body-font inline-flex items-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                >
                  <Phone size={14} /> Call
                </a>
              ) : null}
              {parent.email ? (
                <a
                  href={`mailto:${parent.email}`}
                  className="body-font inline-flex items-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                >
                  <Mail size={14} /> Email
                </a>
              ) : null}
              <Link
                href="/messages"
                className="body-font inline-flex items-center gap-2 rounded-xl bg-[#1A1020] px-3 py-2 text-xs font-semibold text-white hover:opacity-85"
              >
                <MessageSquareText size={14} /> Message
              </Link>
              {isAdmin && (
                <button
                  onClick={() => setShowEdit(true)}
                  className="body-font inline-flex items-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                >
                  <Pencil size={14} /> Edit
                </button>
              )}
            </div>
          </div>
        </div>

        <dl className="grid border-t border-zinc-100 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Phone", parent.phone ?? "—"],
            ["Email", parent.email ?? "—"],
            ["Member since", formatDate(parent.accountCreatedAt)],
            ["Last login", formatDate(parent.lastLoginAt)],
          ].map(([label, value], index) => (
            <div
              key={label}
              className={`px-5 py-4 sm:px-6 ${
                index < 3 ? "lg:border-r lg:border-zinc-100" : ""
              } ${index < 2 ? "border-b border-zinc-100 lg:border-b-0" : ""}`}
            >
              <dt className="body-font text-[11px] uppercase tracking-wide text-zinc-400">
                {label}
              </dt>
              <dd className="body-font mt-1 break-words text-sm font-medium text-zinc-700">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white">
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="atlas-font text-lg font-black text-[#1A1020]">
              Children
            </h2>
            <p className="body-font mt-1 text-xs text-zinc-500">
              {parent.children.length} student
              {parent.children.length === 1 ? "" : "s"} linked to this parent.
            </p>
          </div>
          <UsersRound size={19} className="text-[#406AAF]" />
        </div>

        {parent.children.length === 0 ? (
          <p className="body-font px-5 py-10 text-center text-sm text-zinc-400">
            No children are linked to this profile.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {parent.children.map((child) => (
              <Link
                key={child.id}
                href={`/academics/students/${child.id}`}
                className="group flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-[#F9FAFC] sm:px-6"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-400">
                  <UserRound size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="body-font text-sm font-semibold text-[#1A1020]">
                      {child.firstName} {child.lastName}
                    </p>
                    {child.isPrimaryContact ? (
                      <span className="body-font rounded-full bg-[#EEF4FC] px-2 py-0.5 text-[10px] font-semibold text-[#406AAF]">
                        Primary contact
                      </span>
                    ) : null}
                  </div>
                  <p className="body-font mt-1 text-xs text-zinc-500">
                    {child.studentId} · {child.gradeName} {child.sectionName}
                  </p>
                </div>
                <div className="body-font hidden items-center gap-1.5 text-xs text-zinc-400 sm:flex">
                  <CalendarDays size={13} />
                  Born {formatDate(child.dateOfBirth)}
                </div>
                <ChevronRight
                  size={16}
                  className="text-zinc-300 group-hover:text-[#406AAF]"
                />
              </Link>
            ))}
          </div>
        )}
      </section>

      {showEdit && (
        <EditContactModal
          parent={parent}
          onClose={() => setShowEdit(false)}
          onSaved={(updated) => setParent(updated)}
        />
      )}
    </div>
  );
}
