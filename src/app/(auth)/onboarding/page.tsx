'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { resolveHomePath } from '@/context/AuthContext';
import type { AuthUser } from '@/types/auth';
import Image from 'next/image';
import Logo from '@/assets/common/atlas-icon.png';
import { Eye, EyeOff, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';

interface InviteInfo {
  token: string;
  phone: string;
  name?: string | null;
  role: string;
  onboardingMode: 'OTP' | 'PASSWORD';
  expiresAt: string;
  school: {
    id: string;
    name?: string | null;
    logo?: string | null;
    brandColor?: string | null;
  };
}

type Step = 'loading' | 'invalid' | 'form' | 'otp-send' | 'otp-verify' | 'details' | 'done';

const ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Administrator',
  TEACHER: 'Teacher',
  STAFF: 'Staff',
  PARENT: 'Parent',
};

function maskPhone(phone: string) {
  if (phone.length <= 4) return phone;
  return phone.slice(0, -4).replace(/\d/g, '•') + phone.slice(-4);
}

export default function OnboardingPage() {
  return (
    <Suspense>
      <OnboardingContent />
    </Suspense>
  );
}

function OnboardingContent() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get('token') ?? '';

  const [step, setStep] = useState<Step>('loading');
  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [tokenError, setTokenError] = useState('');

  /* shared fields */
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  /* OTP state */
  const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  /* ── Load invite on mount ── */
  useEffect(() => {
    if (!token) { setTokenError('No invite token found in the link.'); setStep('invalid'); return; }

    fetch(`/api/atlas/auth/invite/validate?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message ?? 'Invalid invite.');
        return data as InviteInfo;
      })
      .then((data) => {
        setInvite(data);
        setName(data.name ?? '');
        if (data.onboardingMode === 'OTP') {
          setStep('otp-send');
        } else {
          setStep('form');
        }
      })
      .catch((e) => {
        setTokenError(e.message ?? 'This invite link is invalid or has expired.');
        setStep('invalid');
      });
  }, [token]);

  /* ── Resend cooldown ── */
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = setInterval(() => setResendCooldown(c => c - 1), 1000);
    return () => clearInterval(id);
  }, [resendCooldown]);

  /* ── Send OTP ── */
  async function sendOtp() {
    if (!invite) return;
    setOtpSending(true);
    setError('');
    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: invite.phone, inviteToken: token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? 'Failed to send OTP.');
      setStep('otp-verify');
      setResendCooldown(60);
    } catch (e: any) {
      setError(e.message ?? 'Could not send the verification code.');
    } finally {
      setOtpSending(false);
    }
  }

  /* ── OTP digit input ── */
  function handleOtpInput(i: number, val: string) {
    const digit = val.replace(/\D/g, '').slice(-1);
    const next = [...otpCode];
    next[i] = digit;
    setOtpCode(next);
    if (digit && i < 5) otpRefs.current[i + 1]?.focus();
  }

  function handleOtpKeyDown(i: number, e: React.KeyboardEvent) {
    if (e.key === 'Backspace' && !otpCode[i] && i > 0) {
      otpRefs.current[i - 1]?.focus();
    }
  }

  /* ── Verify OTP ── */
  async function verifyOtp() {
    if (!invite) return;
    const code = otpCode.join('');
    if (code.length < 6) { setError('Enter the full 6-digit code.'); return; }
    setOtpVerifying(true);
    setError('');
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: invite.phone, code, inviteToken: token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? 'Incorrect code.');
      setStep('details');
    } catch (e: any) {
      setError(e.message ?? 'Verification failed. Please try again.');
    } finally {
      setOtpVerifying(false);
    }
  }

  /* ── Complete onboarding ── */
  async function handleComplete(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!name.trim()) { setError('Please enter your full name.'); return; }

    if (invite?.onboardingMode === 'PASSWORD') {
      if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
      if (password !== confirm) { setError('Passwords do not match.'); return; }
    }

    setSubmitting(true);
    try {
      const body: Record<string, unknown> = {
        token,
        phone: invite!.phone,
        name: name.trim(),
        email: email.trim() || undefined,
      };
      if (invite?.onboardingMode === 'PASSWORD') body.password = password;

      const res = await fetch('/api/auth/onboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? 'Failed to complete setup.');
      setStep('done');
      const home = data.user ? resolveHomePath(data.user as AuthUser) : '/dashboard';
      setTimeout(() => router.replace(home), 1500);
    } catch (e: any) {
      setError(e.message ?? 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const accent = invite?.school.brandColor ?? '#427AB5';
  const isOtp = invite?.onboardingMode === 'OTP';

  /* ─────────────────────────── Render ─────────────────────────── */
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

        {/* Invalid */}
        {step === 'invalid' && (
          <div className="bg-[#0F1C2E] border border-white/8 rounded-2xl p-8 text-center">
            <AlertTriangle size={32} className="text-rose-400 mx-auto mb-4" />
            <p className="atlas-font text-lg font-semibold text-white mb-2">Invite Invalid</p>
            <p className="body-font text-sm text-[#5A7394]">{tokenError}</p>
          </div>
        )}

        {/* ── OTP — Send step ── */}
        {step === 'otp-send' && invite && (
          <div className="bg-[#0F1C2E] border border-white/8 rounded-2xl overflow-hidden">
            <SchoolHeader invite={invite} accent={accent} />
            <div className="px-8 py-6">
              <h1 className="atlas-font text-2xl font-semibold text-white mb-1">Verify your phone</h1>
              <p className="body-font text-[13px] text-[#5A7394] mb-6">
                We'll send a 6-digit code to <span className="text-white font-medium">{maskPhone(invite.phone)}</span>.
              </p>
              {error && <ErrorBox text={error} />}
              <button
                onClick={sendOtp}
                disabled={otpSending}
                style={{ backgroundColor: accent }}
                className="w-full rounded-lg py-2.5 body-font text-[14px] font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {otpSending ? 'Sending…' : 'Send verification code'}
              </button>
            </div>
          </div>
        )}

        {/* ── OTP — Verify step ── */}
        {step === 'otp-verify' && invite && (
          <div className="bg-[#0F1C2E] border border-white/8 rounded-2xl overflow-hidden">
            <SchoolHeader invite={invite} accent={accent} />
            <div className="px-8 py-6">
              <h1 className="atlas-font text-2xl font-semibold text-white mb-1">Enter the code</h1>
              <p className="body-font text-[13px] text-[#5A7394] mb-6">
                Code sent to <span className="text-white font-medium">{maskPhone(invite.phone)}</span>
              </p>

              {/* 6-digit input */}
              <div className="flex gap-2 justify-between mb-6">
                {otpCode.map((digit, i) => (
                  <input
                    key={i}
                    ref={el => { otpRefs.current[i] = el; }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={e => handleOtpInput(i, e.target.value)}
                    onKeyDown={e => handleOtpKeyDown(i, e)}
                    className="h-12 w-12 rounded-lg border border-white/8 bg-[#080F1A] text-center text-lg font-semibold text-white outline-none focus:border-[#427AB5] transition-colors"
                  />
                ))}
              </div>

              {error && <ErrorBox text={error} />}

              <button
                onClick={verifyOtp}
                disabled={otpVerifying || otpCode.join('').length < 6}
                style={{ backgroundColor: accent }}
                className="w-full rounded-lg py-2.5 body-font text-[14px] font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {otpVerifying ? 'Verifying…' : 'Verify Code'}
              </button>

              <div className="mt-4 text-center">
                {resendCooldown > 0 ? (
                  <p className="body-font text-[12px] text-[#3F5570]">Resend in {resendCooldown}s</p>
                ) : (
                  <button
                    onClick={sendOtp}
                    disabled={otpSending}
                    className="inline-flex items-center gap-1.5 body-font text-[12px] text-[#427AB5] hover:text-white transition-colors disabled:opacity-50"
                  >
                    <RefreshCw size={11} /> Resend code
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Details form (OTP verified OR PASSWORD mode) ── */}
        {(step === 'form' || step === 'details') && invite && (
          <div className="bg-[#0F1C2E] border border-white/8 rounded-2xl overflow-hidden">
            <SchoolHeader invite={invite} accent={accent} />
            <form onSubmit={handleComplete} className="px-8 py-6 space-y-4" noValidate>
              <div>
                <h1 className="atlas-font text-2xl font-semibold text-white">
                  {step === 'details' ? 'Almost done!' : 'Create your account'}
                </h1>
                <p className="body-font text-[13px] text-[#5A7394] mt-1">
                  {isOtp ? 'Phone verified. Fill in the rest to finish.' : 'Set up your credentials to continue.'}
                </p>
              </div>

              {/* Name */}
              <label className="body-font text-[12px] font-medium text-[#5A7394] block">
                Full Name
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  placeholder="Your full name"
                  className="mt-1.5 w-full rounded-lg border border-white/8 bg-[#080F1A] px-3.5 py-2.5 text-[13px] text-white outline-none placeholder:text-[#243650] focus:border-[#427AB5] transition-colors"
                />
              </label>

              {/* Email (optional for all roles) */}
              <label className="body-font text-[12px] font-medium text-[#5A7394] block">
                Email <span className="text-[#2E4460]">(optional)</span>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-lg border border-white/8 bg-[#080F1A] px-3.5 py-2.5 text-[13px] text-white outline-none placeholder:text-[#243650] focus:border-[#427AB5] transition-colors"
                />
              </label>

              {/* Password fields — only for PASSWORD mode */}
              {!isOtp && (
                <>
                  <label className="body-font text-[12px] font-medium text-[#5A7394] block">
                    Password
                    <div className="relative mt-1.5">
                      <input
                        type={showPw ? 'text' : 'password'}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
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
                  <label className="body-font text-[12px] font-medium text-[#5A7394] block">
                    Confirm Password
                    <div className="relative mt-1.5">
                      <input
                        type={showConfirm ? 'text' : 'password'}
                        value={confirm}
                        onChange={e => setConfirm(e.target.value)}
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
                </>
              )}

              {error && <ErrorBox text={error} />}

              <button
                type="submit"
                disabled={submitting}
                style={{ backgroundColor: accent }}
                className="w-full rounded-lg py-2.5 body-font text-[14px] font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-opacity mt-1"
              >
                {submitting ? 'Setting up…' : 'Complete Setup'}
              </button>
            </form>
          </div>
        )}

        {/* Done */}
        {step === 'done' && (
          <div className="bg-[#0F1C2E] border border-white/8 rounded-2xl p-10 text-center">
            <CheckCircle2 size={40} className="text-emerald-400 mx-auto mb-4" />
            <p className="atlas-font text-xl font-semibold text-white mb-2">You're all set!</p>
            <p className="body-font text-sm text-[#5A7394]">Redirecting to your dashboard…</p>
          </div>
        )}

      </div>
    </div>
  );
}

/* ── Shared sub-components ── */

function SchoolHeader({ invite, accent }: { invite: InviteInfo; accent: string }) {
  return (
    <div className="px-8 pt-8 pb-5 border-b border-white/6 flex items-center gap-3">
      {invite.school.logo ? (
        <img src={invite.school.logo} alt={invite.school.name ?? ''} className="h-9 w-9 rounded-xl object-cover shrink-0" />
      ) : (
        <div className="h-9 w-9 rounded-xl flex items-center justify-center text-white font-bold shrink-0"
          style={{ backgroundColor: accent }}>
          {(invite.school.name ?? 'S').charAt(0)}
        </div>
      )}
      <div className="min-w-0">
        <p className="body-font text-[11px] text-[#5A7394]">Invite to {ROLE_LABEL[invite.role] ?? invite.role}</p>
        <p className="body-font text-sm font-semibold text-white truncate">{invite.school.name}</p>
      </div>
    </div>
  );
}

function ErrorBox({ text }: { text: string }) {
  return (
    <p className="body-font text-[12px] rounded-lg bg-rose-500/10 border border-rose-500/20 px-3.5 py-2.5 text-rose-400 mb-2">
      {text}
    </p>
  );
}
