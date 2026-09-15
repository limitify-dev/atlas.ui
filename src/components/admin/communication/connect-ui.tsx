"use client";

/**
 * Atlas Connect — shared UI primitives.
 *
 * One card language, one field language, one spacing rhythm for every Connect
 * surface (announcements, polls, events, moments, compose). Tailwind v4 +
 * the app's own type classes (`atlas-font` = Cabinet Grotesk display,
 * `body-font` = DM Sans). Accent is `#427AB5`.
 */
import type { ReactNode, ElementType } from "react";
import { cn } from "@/lib/utils";

export const ACCENT = "#427AB5";
export const INK = "#1A1020";

/* ── Card ──────────────────────────────────────────────────────────────── */
export const cardShell =
  "bg-white rounded-2xl border border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200";
export const cardInteractive = cn(
  cardShell,
  "hover:shadow-[0_18px_36px_-14px_rgba(15,23,42,0.16)] hover:border-zinc-300 hover:-translate-y-0.5 text-left w-full",
);

export function ConnectCard({
  children,
  onClick,
  media,
  className,
  as,
}: {
  children: ReactNode;
  onClick?: () => void;
  /** Rendered flush at the top of the card, no padding. */
  media?: ReactNode;
  className?: string;
  as?: "div" | "button";
}) {
  const Tag: ElementType = as ?? (onClick ? "button" : "div");
  return (
    <Tag
      onClick={onClick}
      className={cn(onClick ? cardInteractive : cardShell, "overflow-hidden", className)}
    >
      {media}
      <div className="p-4">{children}</div>
    </Tag>
  );
}

/* ── Section header ────────────────────────────────────────────────────── */
export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="bg-white border-b border-zinc-100 px-6 py-4 flex items-center justify-between shrink-0">
      <div>
        <p className="atlas-font text-lg font-black text-[#1A1020] leading-tight">
          {title}
        </p>
        {subtitle && (
          <p className="body-font text-xs text-zinc-400 mt-0.5">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}

/* ── Buttons (inline, lightweight) ────────────────────────────────────── */
export function PrimaryButton({
  children,
  onClick,
  disabled,
  type = "button",
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl bg-[#427AB5] text-white px-5 py-2.5 body-font text-sm font-semibold hover:bg-[#396a9e] transition-colors disabled:opacity-45 disabled:pointer-events-none shadow-sm shadow-sky-900/10",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  onClick,
  disabled,
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 hover:border-zinc-300 transition-colors disabled:opacity-45 disabled:pointer-events-none",
        className,
      )}
    >
      {children}
    </button>
  );
}

/* ── Chip (selectable) ────────────────────────────────────────────────── */
export function Chip({
  children,
  active,
  onClick,
  color,
}: {
  children: ReactNode;
  active?: boolean;
  onClick?: () => void;
  /** Fill colour when active; defaults to the accent. */
  color?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 body-font text-xs font-semibold transition-colors",
        active
          ? "text-white border-transparent"
          : "bg-white text-zinc-500 border-zinc-200 hover:border-zinc-300 hover:text-zinc-700",
      )}
      style={active ? { backgroundColor: color ?? ACCENT } : undefined}
    >
      {children}
    </button>
  );
}

/* ── Status / audience pill (non-interactive) ─────────────────────────── */
export function Pill({
  children,
  tone = "neutral",
  icon: Icon,
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "success" | "warning" | "danger";
  icon?: ElementType;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-zinc-100 text-zinc-500",
    accent: "bg-[#427AB5]/12 text-[#396a9e]",
    success: "bg-emerald-50 text-emerald-700",
    warning: "bg-amber-50 text-amber-700",
    danger: "bg-rose-50 text-rose-600",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 body-font text-[10px] font-bold uppercase tracking-wide",
        tones[tone],
      )}
    >
      {Icon && <Icon size={10} />}
      {children}
    </span>
  );
}

/* ── Meta row (dotted) ───────────────────────────────────────────────── */
export function MetaRow({
  items,
}: {
  items: { icon?: ElementType; text: string }[];
}) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap body-font text-[11px] text-zinc-400">
      {items.map((it, i) => {
        const Icon = it.icon;
        return (
          <span key={i} className="inline-flex items-center gap-1">
            {i > 0 && <span className="w-0.5 h-0.5 rounded-full bg-zinc-300 mr-1" />}
            {Icon && <Icon size={11} />}
            {it.text}
          </span>
        );
      })}
    </div>
  );
}

/* ── Empty state ─────────────────────────────────────────────────────── */
export function EmptyState({
  icon: Icon,
  title,
  hint,
  action,
}: {
  icon: ElementType;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center gap-2">
      <div className="w-14 h-14 rounded-2xl bg-zinc-100 flex items-center justify-center mb-1">
        <Icon size={24} className="text-zinc-400" />
      </div>
      <p className="atlas-font text-sm font-black text-[#1A1020]">{title}</p>
      {hint && (
        <p className="body-font text-xs text-zinc-400 max-w-xs leading-relaxed">
          {hint}
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/* ── Form field ──────────────────────────────────────────────────────── */
export const fieldInput =
  "w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 body-font text-[15px] outline-none text-zinc-800 placeholder-zinc-300 focus:border-[#427AB5] focus:ring-2 focus:ring-[#427AB5]/15 transition-shadow";
export const fieldTextarea = cn(fieldInput, "resize-none leading-relaxed");

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="flex items-baseline gap-2 mb-1.5">
        <span className="body-font text-xs font-bold text-zinc-600 uppercase tracking-wide">
          {label}
        </span>
        {hint && <span className="body-font text-[11px] text-zinc-400">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

/* ── Step dots ───────────────────────────────────────────────────────── */
export function StepDots({ total, active }: { total: number; active: number }) {
  return (
    <div className="flex items-center justify-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 rounded-full transition-all duration-200",
            i === active ? "w-5 bg-[#427AB5]" : "w-1.5 bg-zinc-200",
          )}
        />
      ))}
    </div>
  );
}
