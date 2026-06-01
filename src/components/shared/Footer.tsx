"use client";

import Image from "next/image";
import Link from "next/link";
import LimitifyLogo from "@/assets/common/limitify.png";

/* ── App store badges ────────────────────────────────────── */

function AppleBadge() {
  return (
    <a
      href="#"
      aria-label="Download on the App Store"
      className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 transition-all hover:border-white/20 hover:bg-white/10"
    >
      {/* Apple logo */}
      <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
      </svg>
      <div>
        <p className="body-font text-[10px] leading-none text-white/50">
          Download on the
        </p>
        <p className="body-font text-[14px] font-semibold leading-tight text-white">
          App Store
        </p>
      </div>
    </a>
  );
}

function PlayBadge() {
  return (
    <a
      href="#"
      aria-label="Get it on Google Play"
      className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 transition-all hover:border-white/20 hover:bg-white/10"
    >
      {/* Google Play triangle logo */}
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path
          d="M3.18 23.76c.3.16.64.19.97.08L14.86 12 3.13.12C2.8.01 2.45.04 2.16.2 1.6.52 1.25 1.12 1.25 1.78v20.44c0 .66.35 1.26.93 1.54z"
          fill="#EA4335"
        />
        <path
          d="M22.06 10.2l-3.3-1.88L14.86 12l3.9 3.68 3.3-1.88c.94-.54.94-1.06 0-1.6z"
          fill="#FBBC04"
        />
        <path
          d="M3.18.24l11.68 11.77 3.9-3.69L5.1.22C4.44-.16 3.67-.02 3.18.24z"
          fill="#4285F4"
        />
        <path
          d="M3.18 23.76c.49.26 1.26.4 1.92.02l13.66-7.1-3.9-3.68L3.18 23.76z"
          fill="#34A853"
        />
      </svg>
      <div>
        <p className="body-font text-[10px] leading-none text-white/50">
          Get it on
        </p>
        <p className="body-font text-[14px] font-semibold leading-tight text-white">
          Google Play
        </p>
      </div>
    </a>
  );
}

/* ── Footer ──────────────────────────────────────────────── */

export default function Footer() {
  return (
    <footer className="w-full border-t border-white/[0.07] bg-[#100C08]">
      <div className="mx-auto w-full max-w-350 px-4 py-10 sm:px-6 md:px-8 lg:px-12 xl:px-16 md:py-12 lg:py-14">
        {/* Main row: logo + app badges + Limitify */}
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          {/* Logo + copyright */}
          <div className="flex flex-col items-center gap-2 text-center md:items-start md:text-left">
            <div className="atlas-brand text-xl text-white sm:text-2xl">
              Atlas
            </div>
            <div className="body-font text-xs text-[#e2e3e3] sm:text-sm">
              © {new Date().getFullYear()} Atlas · A{" "}
              <a
                href="https://limitify.rw"
                className="transition-opacity hover:opacity-100"
                style={{ opacity: 0.6 }}
                target="_blank"
                rel="noopener noreferrer"
              >
                Limitify
              </a>{" "}
              product.
            </div>
          </div>

          {/* App store badges */}
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <p className="body-font text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2E4460] sm:hidden">
              Get the app
            </p>
            <div className="flex gap-3">
              <AppleBadge />
              <PlayBadge />
            </div>
          </div>

          {/* Limitify brand */}
          <div className="flex items-center justify-center">
            <a
              href="https://limitify.rw"
              className="transition-opacity hover:opacity-100"
              style={{ opacity: 0.45 }}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Image
                src={LimitifyLogo}
                alt="Limitify Logo"
                width={120}
                height={40}
                className="h-auto w-auto object-contain"
              />
            </a>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/6 pt-6 text-center sm:flex-row sm:text-left">
          <div className="body-font text-xs text-[#e2e3e3]">
            Empowering education through technology
          </div>
          <div className="body-font flex gap-4 text-xs text-[#e2e3e3]">
            <Link
              href="/login"
              className="transition-colors hover:text-[#427AB5]"
            >
              Portal
            </Link>
            <Link
              href="/privacy-policy"
              className="transition-colors hover:text-[#427AB5]"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms-of-service"
              className="transition-colors hover:text-[#427AB5]"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
