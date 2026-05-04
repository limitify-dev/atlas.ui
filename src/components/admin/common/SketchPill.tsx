import type { ReactNode } from "react";

export default function SketchPill({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "good" | "warn" | "bad";
}) {
  const toneClass =
    tone === "good"
      ? "bg-[#FFE8BE] text-[#427AB5]"
      : tone === "warn"
        ? "bg-[#F7DD7D]/70 text-[#406AAF]"
        : tone === "bad"
          ? "bg-[#FFE8BE] text-[#406AAF]"
          : "bg-zinc-100 text-zinc-600";

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 body-font text-xs font-medium ${toneClass}`}
    >
      {children}
    </span>
  );
}
