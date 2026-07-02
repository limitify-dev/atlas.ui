'use client';

import { Suspense, useState, FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import AtlasWall from '@/assets/welcome/AtlasWall.png';
import Logo from '@/assets/common/atlas-icon.png';
import { api } from '@/lib/api';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!token) {
      setError('This reset link is invalid or has expired. Request a new one.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword: password });
      setDone(true);
      setTimeout(() => router.push('/login'), 2500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not reset password. The link may have expired.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="mb-7">
        <h2 className="atlas-font text-[28px] font-semibold tracking-[-0.02em] text-white">
          Set a new password
        </h2>
        <p className="body-font mt-1.5 text-[14px] text-[#5A7394]">
          Choose a strong password you don’t use elsewhere.
        </p>
      </div>

      {done ? (
        <div className="flex flex-col gap-4">
          <p className="body-font rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3.5 py-3 text-[13px] text-emerald-300">
            Your password has been reset. Redirecting you to sign in…
          </p>
          <Link
            href="/login"
            className="body-font w-full rounded-lg bg-[#427AB5] py-2.5 text-center text-[14px] font-semibold text-white transition-colors hover:bg-[#3A6DA0]"
          >
            Go to sign in
          </Link>
        </div>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
          <label className="body-font text-[12px] font-medium text-[#5A7394]">
            New password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/8 bg-[#080F1A] px-3.5 py-2.5 text-[13px] text-white outline-none placeholder:text-[#243650] transition-colors focus:border-[#427AB5]"
              placeholder="At least 8 characters"
              autoComplete="new-password"
            />
          </label>

          <label className="body-font text-[12px] font-medium text-[#5A7394]">
            Confirm new password
            <input
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/8 bg-[#080F1A] px-3.5 py-2.5 text-[13px] text-white outline-none placeholder:text-[#243650] transition-colors focus:border-[#427AB5]"
              placeholder="Re-enter your password"
              autoComplete="new-password"
            />
          </label>

          {error && (
            <p className="body-font rounded-lg bg-red-500/10 border border-red-500/20 px-3.5 py-2.5 text-[12px] text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="body-font mt-1 w-full rounded-lg bg-[#427AB5] py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#3A6DA0] active:bg-[#335F8C] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? 'Resetting…' : 'Reset password'}
          </button>

          <Link
            href="/login"
            className="body-font text-[12px] font-medium text-[#5A7394] transition-colors hover:text-white"
          >
            ← Back to sign in
          </Link>
        </form>
      )}
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex h-screen overflow-hidden flex-col lg:grid lg:grid-cols-2 bg-[#100C08]">
      {/* Left panel */}
      <aside className="relative hidden flex-col justify-between p-12 xl:p-16 lg:flex">
        <Image src={AtlasWall} alt="" fill className="object-cover object-center" priority />
        <div className="absolute inset-0 bg-[#100C08]/55" />
        <div className="absolute inset-0 bg-linear-to-b from-[#100C08]/20 via-transparent to-[#100C08]/85" />
        <div className="relative z-10 flex items-center gap-3">
          <Image
            src={Logo}
            alt="Atlas Logo"
            width={36}
            height={36}
            className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-xl p-1.5 bg-white/90 shadow-[0_6px_20px_rgba(20,34,50,0.18)] ring-1 ring-white/70"
          />
          <span className="atlas-brand text-2xl text-white">Atlas</span>
        </div>
        <div className="relative z-10">
          <h1 className="atlas-font text-[clamp(32px,3vw,48px)] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
            Secure your account.
          </h1>
          <p className="body-font mt-3 max-w-sm text-[15px] leading-[1.75] text-white/55">
            Set a new password to regain access to your connected workspace.
          </p>
        </div>
      </aside>

      {/* Right panel */}
      <article className="flex flex-col justify-center bg-[#0C1523] px-8 py-10 sm:px-12 xl:px-16">
        <div className="mb-8 flex items-center justify-between lg:hidden">
          <span className="atlas-brand text-2xl text-white">Atlas</span>
          <Link
            href="/login"
            className="body-font text-sm font-medium text-[#3F5570] transition-colors hover:text-white"
          >
            Sign in
          </Link>
        </div>

        <Suspense fallback={<p className="body-font text-[14px] text-[#5A7394]">Loading…</p>}>
          <ResetPasswordForm />
        </Suspense>
      </article>
    </div>
  );
}
