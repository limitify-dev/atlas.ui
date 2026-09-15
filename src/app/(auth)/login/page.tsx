"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import AtlasWall from "@/assets/welcome/AtlasWall.png";
import Logo from "@/assets/common/atlas-icon.png";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

export default function LoginPage() {
  const { login } = useAuth();

  const [view, setView] = useState<"signin" | "forgot">("signin");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Forgot-password state
  const [resetEmail, setResetEmail] = useState("");
  const [resetSent, setResetSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(identifier, password);
      // Redirect is handled inside login() via resolveHomePath
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post("/auth/request-password-reset", {
        email: resetEmail.trim(),
      });
      setResetSent(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function showForgot() {
    setError(null);
    setResetSent(false);
    setResetEmail(identifier.includes("@") ? identifier : "");
    setView("forgot");
  }

  function backToSignin() {
    setError(null);
    setView("signin");
  }

  return (
    <div className="flex min-h-dvh flex-col lg:grid lg:h-screen lg:grid-cols-2 lg:overflow-hidden bg-[#100C08]">
      {/* ── Left panel: image + copy ── */}
      <aside className="relative hidden flex-col justify-between p-12 xl:p-16 lg:flex">
        <Image
          src={AtlasWall}
          alt=""
          fill
          className="object-cover object-center"
          priority
        />
        <div className="absolute inset-0 bg-[#100C08]/55" />
        <div className="absolute inset-0 bg-linear-to-b from-[#100C08]/20 via-transparent to-[#100C08]/85" />

        {/* Logo */}
        <div
          className="relative z-10 flex items-center gap-3"
          style={{ fontSize: "clamp(20px, 5vw, 26px)" }}
        >
          <Image
            src={Logo}
            alt="Atlas Logo"
            width={36}
            height={36}
            className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-xl p-1.5 bg-white/90 shadow-[0_6px_20px_rgba(20,34,50,0.18)] ring-1 ring-white/70"
          />
          <span className="atlas-brand text-2xl text-white">Atlas</span>
        </div>

        {/* Copy */}
        <div className="relative z-10">
          <h1 className="atlas-font text-[clamp(32px,3vw,48px)] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
            Welcome back
          </h1>
          <p className="body-font mt-3 max-w-sm text-[15px] leading-[1.75] text-white/55">
            Sign in to manage classes, students, attendance, and parent
            communication in one connected workspace.
          </p>
        </div>
      </aside>

      {/* ── Right panel: form ── */}
      <article className="flex min-h-dvh flex-col justify-center overflow-y-auto bg-[#0C1523] px-6 py-8 sm:px-12 lg:min-h-0 xl:px-16">
        {/* Mobile logo + back link */}
        <div className="mb-8 flex items-center justify-between lg:hidden">
          <span className="atlas-brand text-2xl text-white">Atlas</span>
          <Link
            href="/"
            className="body-font text-sm font-medium text-[#3F5570] transition-colors hover:text-white"
          >
            Back to site
          </Link>
        </div>

        {/* Heading */}
        <div className="mb-7">
          <h2 className="atlas-font text-[28px] font-semibold tracking-[-0.02em] text-white">
            {view === "signin"
              ? "Sign in to your portal"
              : "Reset your password"}
          </h2>
          <p className="body-font mt-1.5 text-[14px] text-[#5A7394]">
            {view === "signin"
              ? "Use your school account credentials to continue."
              : "Enter your account email and we’ll send you a reset link."}
          </p>
        </div>

        {view === "signin" ? (
          <form
            className="flex flex-col gap-4"
            onSubmit={handleSubmit}
            noValidate
          >
            <label className="body-font text-[12px] font-medium text-[#5A7394]">
              Username or email
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/8 bg-[#080F1A] px-3.5 py-2.5 text-[16px] text-white sm:text-[13px] outline-none placeholder:text-[#243650] transition-colors focus:border-[#427AB5]"
                placeholder="username or you@school.edu"
                autoComplete="username"
              />
            </label>

            <label className="body-font text-[12px] font-medium text-[#5A7394]">
              Password
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/8 bg-[#080F1A] px-3.5 py-2.5 text-[16px] text-white sm:text-[13px] outline-none placeholder:text-[#243650] transition-colors focus:border-[#427AB5]"
                placeholder="Enter your password"
                autoComplete="current-password"
              />
            </label>

            <div className="flex items-center justify-between">
              <label className="body-font flex cursor-pointer items-center gap-2 text-[12px] text-[#5A7394]">
                <input
                  type="checkbox"
                  className="h-3.5 w-3.5 accent-[#427AB5]"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={showForgot}
                className="body-font text-[12px] font-medium text-[#427AB5] transition-colors hover:text-white"
              >
                Forgot password?
              </button>
            </div>

            {/* Inline error */}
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
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </form>
        ) : resetSent ? (
          <div className="flex flex-col gap-4">
            <p className="body-font rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3.5 py-3 text-[13px] text-emerald-300">
              If an account exists for{" "}
              <span className="font-semibold">{resetEmail}</span>, a password
              reset link has been sent. Check your inbox and follow the link to
              set a new password.
            </p>
            <button
              type="button"
              onClick={backToSignin}
              className="body-font w-full rounded-lg bg-[#427AB5] py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#3A6DA0]"
            >
              Back to sign in
            </button>
          </div>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={handleForgotSubmit}
            noValidate
          >
            <label className="body-font text-[12px] font-medium text-[#5A7394]">
              Account email
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/8 bg-[#080F1A] px-3.5 py-2.5 text-[16px] text-white sm:text-[13px] outline-none placeholder:text-[#243650] transition-colors focus:border-[#427AB5]"
                placeholder="you@school.edu"
                autoComplete="email"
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
              {loading ? "Sending…" : "Send reset link"}
            </button>

            <button
              type="button"
              onClick={backToSignin}
              className="body-font text-[12px] font-medium text-[#5A7394] transition-colors hover:text-white"
            >
              ← Back to sign in
            </button>
          </form>
        )}

        {/* Bottom links */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="body-font hidden text-[11px] text-[#2E4460] transition-colors hover:text-[#427AB5] lg:block"
          >
            Back to site
          </Link>
          <span className="hidden text-[#1A2A3A] lg:block">·</span>
          <Link
            href="/privacy-policy"
            className="body-font text-[11px] text-[#2E4460] transition-colors hover:text-[#427AB5]"
          >
            Privacy Policy
          </Link>
          <span className="text-[#1A2A3A]">·</span>
          <Link
            href="/terms-of-service"
            className="body-font text-[11px] text-[#2E4460] transition-colors hover:text-[#427AB5]"
          >
            Terms of Service
          </Link>
        </div>
      </article>
    </div>
  );
}
