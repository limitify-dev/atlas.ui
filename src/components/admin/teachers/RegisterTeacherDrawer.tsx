'use client';

import { useRef, useState } from 'react';
import { api } from '@/lib/api';
import { CheckCircle2, Send, Trash2, UserRound, X } from 'lucide-react';

interface RegisterForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  gender: string;
  department: string;
  joiningDate: string;
  qualification: string;
  specialization: string;
  dateOfBirth: string;
}

export default function RegisterTeacherDrawer({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [form, setForm] = useState<RegisterForm>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    gender: 'MALE',
    department: '',
    joiningDate: new Date().toISOString().split('T')[0],
    qualification: '',
    specialization: '',
    dateOfBirth: '',
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  function set(field: keyof RegisterForm, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function onPickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    e.target.value = '';
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('First and last name are required.');
      return;
    }
    if (!form.email.trim()) {
      setError('Email is required.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('firstName', form.firstName.trim());
      fd.append('lastName', form.lastName.trim());
      fd.append('email', form.email.trim());
      if (form.phone.trim()) fd.append('phone', form.phone.trim());
      if (form.gender) fd.append('gender', form.gender);
      if (form.department.trim()) fd.append('department', form.department.trim());
      if (form.joiningDate) fd.append('joiningDate', form.joiningDate);
      if (form.qualification.trim())
        fd.append('qualification', form.qualification.trim());
      if (form.specialization.trim())
        fd.append('specialization', form.specialization.trim());
      if (form.dateOfBirth) fd.append('dateOfBirth', form.dateOfBirth);
      if (photoFile) fd.append('photo', photoFile);

      await api.post('/teachers', fd);
      setDone(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1400);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to register teacher.');
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    'w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 body-font text-sm text-[#1A1020] outline-none focus:border-[#406AAF] focus:bg-white transition-colors';
  const labelCls = 'block body-font text-xs font-medium text-zinc-500 mb-1';
  const selectCls =
    'w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-zinc-600 outline-none cursor-pointer focus:border-[#406AAF]';

  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl z-50 flex flex-col overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 sticky top-0 bg-white">
          <h2 className="atlas-font text-base font-black text-[#1A1020] tracking-tight">
            Register Teacher
          </h2>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-700 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {done ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center">
            <CheckCircle2 size={40} className="text-emerald-500" />
            <p className="atlas-font text-base font-black text-[#1A1020]">
              Teacher registered!
            </p>
            <p className="body-font text-sm text-zinc-400">
              {form.email
                ? `An invite to set up their account has been sent to ${form.email}.`
                : `${form.firstName} ${form.lastName} has been added to the system.`}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-y-auto">
            <div className="flex-1 px-5 py-5 space-y-4">
              {/* Photo */}
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-zinc-200 bg-zinc-100 flex items-center justify-center">
                  {photoPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photoPreview} alt="Teacher" className="h-full w-full object-cover" />
                  ) : (
                    <UserRound size={24} className="text-zinc-400" />
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                  >
                    {photoPreview ? 'Change photo' : 'Add photo'}
                  </button>
                  {photoPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoFile(null);
                        setPhotoPreview(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 body-font text-xs font-semibold text-zinc-500 hover:border-rose-200 hover:text-rose-600"
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onPickPhoto}
                  />
                </div>
              </div>

              {/* Name row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>
                    First Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    className={inputCls}
                    placeholder="John"
                    value={form.firstName}
                    onChange={(e) => set('firstName', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    Last Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    className={inputCls}
                    placeholder="Doe"
                    value={form.lastName}
                    onChange={(e) => set('lastName', e.target.value)}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className={labelCls}>
                  Email <span className="text-rose-400">*</span>
                </label>
                <input
                  type="email"
                  className={inputCls}
                  placeholder="teacher@school.edu"
                  value={form.email}
                  onChange={(e) => set('email', e.target.value)}
                />
              </div>

              {/* Phone & Gender */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Phone</label>
                  <input
                    className={inputCls}
                    placeholder="+250 788 000 000"
                    value={form.phone}
                    onChange={(e) => set('phone', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Gender</label>
                  <select
                    className={selectCls}
                    value={form.gender}
                    onChange={(e) => set('gender', e.target.value)}
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                  </select>
                </div>
              </div>

              {/* Department & Joining Date */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Department</label>
                  <input
                    className={inputCls}
                    placeholder="Science"
                    value={form.department}
                    onChange={(e) => set('department', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Joining Date</label>
                  <input
                    type="date"
                    className={inputCls}
                    value={form.joiningDate}
                    onChange={(e) => set('joiningDate', e.target.value)}
                  />
                </div>
              </div>

              {/* Date of Birth */}
              <div>
                <label className={labelCls}>Date of Birth</label>
                <input
                  type="date"
                  className={inputCls}
                  value={form.dateOfBirth}
                  onChange={(e) => set('dateOfBirth', e.target.value)}
                />
              </div>

              {/* Qualification & Specialization */}
              <div>
                <label className={labelCls}>Qualification</label>
                <input
                  className={inputCls}
                  placeholder="PhD in Physics"
                  value={form.qualification}
                  onChange={(e) => set('qualification', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Specialization</label>
                <input
                  className={inputCls}
                  placeholder="Quantum Mechanics"
                  value={form.specialization}
                  onChange={(e) => set('specialization', e.target.value)}
                />
              </div>

              {error && (
                <p className="body-font text-xs text-rose-600 rounded-lg bg-rose-50 border border-rose-100 px-3 py-2">
                  {error}
                </p>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-zinc-100 flex gap-2 sticky bottom-0 bg-white">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 body-font text-sm font-medium text-zinc-600 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-lg py-2 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 inline-flex items-center justify-center gap-1.5 body-font text-sm font-semibold text-white bg-[#1A1020] hover:opacity-90 rounded-lg py-2 transition-opacity disabled:opacity-50"
              >
                <Send size={13} />
                {saving ? 'Registering…' : 'Register'}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
