import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AcademicsActionButton({
  icon: Icon,
  children,
  tone = "soft",
  onClick,
}: {
  icon?: LucideIcon;
  children: React.ReactNode;
  tone?: "soft" | "dark";
  onClick?: () => void;
}) {
  return (
    <button onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold body-font",
        tone === "dark"
          ? "bg-[#1A1020] text-white"
          : "border border-zinc-200 bg-white text-zinc-600",
      )}
    >
      {Icon ? <Icon size={13} /> : null}
      {children}
    </button>
  );
}
