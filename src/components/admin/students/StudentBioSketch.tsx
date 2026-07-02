'use client';

import { useRef, useState } from 'react';
import { UserRound, Camera, Loader2, Plus, Trash2 } from 'lucide-react';
import SketchCard from '@/components/admin/common/SketchCard';
import { apiFetch } from '@/lib/api';

interface Parent {
  id?: string;
  userId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  relationship?: string;
  isPrimary: boolean;
}

interface StudentBioProps {
  student: {
    id: string;
    firstName: string;
    lastName: string;
    studentId: string;
    email?: string;
    gender?: string;
    dateOfBirth?: string;
    nationality?: string;
    address?: string;
    admissionDate?: string;
    grade?: { name: string };
    section?: { name: string };
    parents?: Parent[];
    photoUrl?: string;
  };
  onUpdated?: (updated: any) => void;
}

function fmt(dateStr?: string) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function LinkParentModal({
  studentId,
  onDone,
  onClose,
}: {
  studentId: string;
  onDone: (updated: any) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', relationship: '', isPrimary: false });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof typeof form, v: string | boolean) =>
    setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch<any>(`/students/${studentId}/parents`, {
        method: 'POST',
        body: form,
      });
      onDone(res.data);
    } catch (err: any) {
      setError(err.message ?? 'Failed to link parent.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <form
        className="w-full max-w-sm rounded-2xl bg-white p-6 space-y-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <h3 className="atlas-font text-lg font-black text-[#1A1020]">Link Parent</h3>
        {error && <p className="body-font text-xs text-rose-500">{error}</p>}
        {[
          { label: 'Full Name', key: 'name' as const, required: true },
          { label: 'Email', key: 'email' as const, required: true, type: 'email' },
          { label: 'Phone', key: 'phone' as const },
          { label: 'Relationship', key: 'relationship' as const, placeholder: 'e.g. Mother, Father, Guardian' },
        ].map(({ label, key, required, type, placeholder }) => (
          <div key={key} className="space-y-1">
            <label className="body-font text-xs text-zinc-500">{label}{required && ' *'}</label>
            <input
              type={type ?? 'text'}
              required={required}
              placeholder={placeholder}
              value={form[key] as string}
              onChange={(e) => set(key, e.target.value)}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 body-font text-sm text-[#1A1020] outline-none focus:border-[#406AAF]"
            />
          </div>
        ))}
        <label className="flex items-center gap-2 body-font text-sm text-zinc-600 cursor-pointer">
          <input
            type="checkbox"
            checked={form.isPrimary}
            onChange={(e) => set('isPrimary', e.target.checked)}
            className="accent-[#406AAF]"
          />
          Set as primary contact
        </label>
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-zinc-200 py-2 body-font text-sm text-zinc-500 hover:bg-zinc-50">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-xl bg-[#406AAF] py-2 body-font text-sm text-white disabled:opacity-60 flex items-center justify-center gap-1.5"
          >
            {saving && <Loader2 size={13} className="animate-spin" />}
            Link Parent
          </button>
        </div>
      </form>
    </div>
  );
}

export default function StudentBioSketch({ student, onUpdated }: StudentBioProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [photoUrl, setPhotoUrl] = useState(student.photoUrl);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [unlinking, setUnlinking] = useState<string | null>(null);
  const [confirmUnlink, setConfirmUnlink] = useState<Parent | null>(null);

  const primaryParent = student.parents?.find((p) => p.isPrimary) ?? student.parents?.[0];
  const otherParents = student.parents?.filter((p) => p !== primaryParent) ?? [];

  const classroom =
    student.grade && student.section
      ? `${student.grade.name}${student.section.name}`
      : student.grade?.name ?? '—';

  const details: [string, string][] = [
    ['Student ID', student.studentId],
    ['Classroom', classroom],
    ['Admission Date', fmt(student.admissionDate)],
    ['Gender', student.gender ? student.gender.charAt(0) + student.gender.slice(1).toLowerCase() : '—'],
    ['Date of Birth', fmt(student.dateOfBirth)],
    ['Nationality', student.nationality || '—'],
    ['Address', student.address || '—'],
  ];

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('photo', file);
      const res = await apiFetch<any>(`/students/${student.id}`, { method: 'PUT', body: fd });
      const url = res.data?.photoUrl ?? photoUrl;
      setPhotoUrl(url);
      onUpdated?.(res.data);
    } catch {
      // silently ignore — photo stays unchanged
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function confirmAndUnlink() {
    const parent = confirmUnlink;
    if (!parent?.userId) return;
    setConfirmUnlink(null);
    setUnlinking(parent.userId);
    try {
      await apiFetch(`/students/${student.id}/parents/${parent.userId}`, { method: 'DELETE' });
      onUpdated?.({ ...student, parents: student.parents?.filter((p) => p.userId !== parent.userId) });
    } catch {
      // ignore
    } finally {
      setUnlinking(null);
    }
  }

  return (
    <>
      <SketchCard title="Bio" className="bg-white border border-zinc-200/70">
        {/* Photo */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-4 h-26 w-26">
            <div className="h-26 w-26 rounded-full border-4 border-[#406AAF] p-1">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={`${student.firstName} ${student.lastName}`}
                  className="h-full w-full rounded-full object-cover"
                />
              ) : (
                <div className="h-full w-full rounded-full bg-zinc-100 flex items-center justify-center">
                  <UserRound size={32} className="text-zinc-400" />
                </div>
              )}
            </div>
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="absolute bottom-0 right-0 h-7 w-7 rounded-full bg-[#406AAF] text-white flex items-center justify-center shadow hover:bg-[#3059a0] transition-colors disabled:opacity-60"
            >
              {uploading ? <Loader2 size={13} className="animate-spin" /> : <Camera size={13} />}
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
          </div>

          <h4 className="atlas-font text-[22px] font-black tracking-tight text-[#1A1020]">
            {student.firstName} {student.lastName}{' '}
            <span className="text-[#F7DD7D]">({student.studentId})</span>
          </h4>
          {student.email && (
            <p className="body-font mt-1 text-sm text-zinc-500">{student.email}</p>
          )}
        </div>

        {/* Personal details */}
        <div className="mt-5 overflow-hidden rounded-xl border border-zinc-100">
          <div className="body-font flex items-center justify-between bg-[#FFE8BE] px-4 py-2 text-sm font-medium text-[#1A1020]">
            <span>Personal Details</span>
          </div>
          <div className="divide-y divide-zinc-100 bg-white">
            {details.map(([k, v]) => (
              <div key={k} className="grid grid-cols-2 gap-3 px-4 py-2.5 body-font text-sm">
                <span className="text-zinc-400">{k}:</span>
                <span className="text-[#1A1020] break-words">{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Parents */}
        <div className="mt-4 overflow-hidden rounded-xl border border-zinc-100">
          <div className="body-font flex items-center justify-between bg-[#FFE8BE] px-4 py-2 text-sm font-medium text-[#1A1020]">
            <span>Parents / Guardians</span>
            <button
              onClick={() => setShowLinkModal(true)}
              className="flex items-center gap-1 text-xs text-[#406AAF] hover:underline"
            >
              <Plus size={12} /> Add
            </button>
          </div>
          <div className="divide-y divide-zinc-100 bg-white">
            {(!student.parents || student.parents.length === 0) && (
              <p className="px-4 py-3 body-font text-sm text-zinc-400">No parents linked.</p>
            )}
            {[primaryParent, ...otherParents].filter(Boolean).map((p) => (
              <div key={p!.email} className="px-4 py-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="body-font text-sm font-medium text-[#1A1020]">
                    {p!.firstName} {p!.lastName}
                    {p!.isPrimary && (
                      <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide text-[#406AAF]">Primary</span>
                    )}
                  </span>
                  {student.parents && student.parents.length > 1 && p!.userId && (
                    <button
                      onClick={() => setConfirmUnlink(p!)}
                      disabled={unlinking === p!.userId}
                      className="text-zinc-300 hover:text-rose-400 transition-colors disabled:opacity-40"
                    >
                      {unlinking === p!.userId ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                    </button>
                  )}
                </div>
                {p!.relationship && <p className="body-font text-xs text-zinc-400">{p!.relationship}</p>}
                <p className="body-font text-xs text-zinc-500">{p!.email}</p>
                {p!.phone && <p className="body-font text-xs text-zinc-500">{p!.phone}</p>}
              </div>
            ))}
          </div>
        </div>
      </SketchCard>

      {showLinkModal && (
        <LinkParentModal
          studentId={student.id}
          onDone={(updated) => { onUpdated?.(updated); setShowLinkModal(false); }}
          onClose={() => setShowLinkModal(false)}
        />
      )}

      {confirmUnlink && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setConfirmUnlink(null)}>
          <div className="w-full max-w-xs rounded-2xl bg-white p-6 shadow-xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="atlas-font text-lg font-black text-[#1A1020]">Remove parent?</h3>
            <p className="body-font text-sm text-zinc-500">
              This will unlink <span className="font-semibold text-[#1A1020]">{confirmUnlink.firstName} {confirmUnlink.lastName}</span> from this student. Their account will not be deleted.
            </p>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setConfirmUnlink(null)}
                className="flex-1 rounded-xl border border-zinc-200 py-2 body-font text-sm text-zinc-500 hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmAndUnlink}
                className="flex-1 rounded-xl bg-rose-500 py-2 body-font text-sm text-white hover:bg-rose-600"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
