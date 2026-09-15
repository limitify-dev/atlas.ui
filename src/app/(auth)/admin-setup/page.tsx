'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { resolveHomePath } from '@/context/AuthContext';
import type { AuthUser } from '@/types/auth';
import Image from 'next/image';
import Logo from '@/assets/common/atlas-icon.png';
import { Eye, EyeOff, CheckCircle2, AlertTriangle } from 'lucide-react';

interface InvitePreview {
  email?: string | null;
  name?: string | null;
  role: string;
  tenantName?: string | null;
  tenantLogo?: string | null;
  brandColor?: string | null;
}

type Step = 'loading' | 'error' | 'form' | 'done' | 'pending-approval';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? '/api/atlas';

export default function AdminSetupPage() {
  return (
    <Suspense>
      <AdminSetupContent />
    </Suspense>
  );
}

function AdminSetupContent() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get('token') ?? '';

  const [step, setStep] = useState<Step>('loading');
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [tokenError, setTokenError] = useState('');

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!token) { setTokenError('No invite token found. Check your email link.'); setStep('error'); return; }

    fetch(`${API_URL}/auth/admin-invite/preview?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message ?? 'Invalid invite.');
        return data;
      })
      .then((data) => {
        setPreview(data);
        setName(data.name ?? '');
        setStep('form');
      })
      .catch((e) => {
        setTokenError(e.message ?? 'This invite link is invalid or has expired.');
        setStep('error');
      });
  }, [token]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    if (!name.trim()) { setFormError('Please enter your full name.'); return; }
    if (password.length < 8) { setFormError('Password must be at least 8 characters.'); return; }
    if (password !== confirm) { setFormError('Passwords do not match.'); return; }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/admin-invite/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, name: name.trim(), password }),
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? 'Setup failed.');
      if (data.pendingApproval) {
        setStep('pending-approval');
        setTimeout(() => router.replace('/login'), 4000);
        return;
      }
      setStep('done');
      const home = data.user ? resolveHomePath(data.user as AuthUser) : '/dashboard';
      setTimeout(() => router.replace(home), 1500);
    } catch (e: any) {
      setFormError(e.message ?? 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const accentColor = preview?.brandColor ?? '#427AB5';

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0C1523] px-4 py-12">
      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="flex items-center gap-2.5 mb-8">
          <Image src={Logo} alt="Atlas" width={32} height={32}
            className="rounded-xl p-1.5 bg-white/90 shadow ring-1 ring-white/70" />
          <span className="atlas-brand text-2xl text-white">Atlas</span>
        </div>

        {/* Loading */}
        {step === 'loading' && (
          <div className="text-center py-16">
            <div className="h-8 w-8 rounded-full border-2 border-[#427AB5] border-t-transparent animate-spin mx-auto" />
            <p className="body-font text-sm text-[#5A7394] mt-4">Validating your invite…</p>
          </div>
        )}

        {/* Error */}
        {step === 'error' && (
          <div className="bg-[#0F1C2E] border border-white/8 rounded-2xl p-8 text-center">
            <AlertTriangle size={32} className="text-rose-400 mx-auto mb-4" />
            <p className="atlas-font text-lg font-semibold text-white mb-2">Invite Invalid</p>
            <p className="body-font text-sm text-[#5A7394]">{tokenError}</p>
          </div>
        )}

        {/* Form */}
        {step === 'form' && preview && (
          <div className="bg-[#0F1C2E] border border-white/8 rounded-2xl overflow-hidden">
            {/* School header */}
            <div className="px-8 pt-8 pb-6 border-b border-white/6">
              <div className="flex items-center gap-3 mb-4">
                {preview.tenantLogo ? (
                  <img src={preview.tenantLogo} alt={preview.tenantName ?? ''} className="h-10 w-10 rounded-xl object-cover" />
                ) : (
                  <div className="h-10 w-10 rounded-xl flex items-center justify-center text-white font-bold text-base"
                    style={{ backgroundColor: accentColor }}>
                    {(preview.tenantName ?? 'S').charAt(0)}
                  </div>
                )}
                <div>
                  <p className="body-font text-[11px] text-[#5A7394]">You've been invited to</p>
                  <p className="body-font text-sm font-semibold text-white">{preview.tenantName ?? 'your school'}</p>
                </div>
              </div>
              <h1 className="atlas-font text-2xl font-semibold tracking-tight text-white">Set up your account</h1>
              <p className="body-font mt-1 text-[13px] text-[#5A7394]">
                {preview.email
                  ? `Signing in as ${preview.email}`
                  : `Create your ${preview.role ? preview.role.toLowerCase() : 'account'} credentials below.`}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="px-8 py-6 space-y-4" noValidate>
              {/* Full name */}
              <label className="body-font text-[12px] font-medium text-[#5A7394] block">
                Full Name
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Your full name"
                  className="mt-1.5 w-full rounded-lg border border-white/8 bg-[#080F1A] px-3.5 py-2.5 text-[13px] text-white outline-none placeholder:text-[#243650] focus:border-[#427AB5] transition-colors"
                />
              </label>

              {/* Password */}
              <label className="body-font text-[12px] font-medium text-[#5A7394] block">
                Password
                <div className="relative mt-1.5">
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Min. 8 characters"
                    className="w-full rounded-lg border border-white/8 bg-[#080F1A] px-3.5 py-2.5 pr-10 text-[13px] text-white outline-none placeholder:text-[#243650] focus:border-[#427AB5] transition-colors"
                  />
                  <button type="button" onClick={() => setShowPw(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#3F5570] hover:text-white transition-colors">
                    {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </label>

              {/* Confirm password */}
              <label className="body-font text-[12px] font-medium text-[#5A7394] block">
                Confirm Password
                <div className="relative mt-1.5">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                    placeholder="Repeat your password"
                    className="w-full rounded-lg border border-white/8 bg-[#080F1A] px-3.5 py-2.5 pr-10 text-[13px] text-white outline-none placeholder:text-[#243650] focus:border-[#427AB5] transition-colors"
                  />
                  <button type="button" onClick={() => setShowConfirm(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#3F5570] hover:text-white transition-colors">
                    {showConfirm ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </label>

              {formError && (
                <p className="body-font text-[12px] rounded-lg bg-rose-500/10 border border-rose-500/20 px-3.5 py-2.5 text-rose-400">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                style={{ backgroundColor: accentColor }}
                className="w-full rounded-lg py-2.5 body-font text-[14px] font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-opacity mt-1"
              >
                {submitting ? 'Creating account…' : 'Create Account & Sign In'}
              </button>
            </form>
          </div>
        )}

        {/* Done */}
        {step === 'done' && (
          <div className="bg-[#0F1C2E] border border-white/8 rounded-2xl p-10 text-center">
            <CheckCircle2 size={40} className="text-emerald-400 mx-auto mb-4" />
            <p className="atlas-font text-xl font-semibold text-white mb-2">Account created!</p>
            <p className="body-font text-sm text-[#5A7394]">Redirecting to your dashboard…</p>
          </div>
        )}

        {/* Pending platform approval */}
        {step === 'pending-approval' && (
          <div className="bg-[#0F1C2E] border border-white/8 rounded-2xl p-10 text-center">
            <div className="h-10 w-10 rounded-full bg-emerald-400/10 border border-emerald-400/20 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={20} className="text-emerald-400" />
            </div>
            <p className="atlas-font text-xl font-semibold text-white mb-2">Account created</p>
            <p className="body-font text-sm text-[#5A7394]">
              Your admin account for {preview?.tenantName ?? 'your school'} is ready.
              Once it&apos;s approved you can sign in with your email and the password
              you just set.
            </p>
            <button
              onClick={() => router.replace('/login')}
              className="mt-6 inline-flex items-center justify-center rounded-lg bg-[#427AB5] px-4 py-2 body-font text-sm font-semibold text-white transition hover:opacity-90"
            >
              Continue to sign in
            </button>
            <p className="body-font mt-3 text-xs text-[#5A7394]">
              Redirecting to the login page…
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
