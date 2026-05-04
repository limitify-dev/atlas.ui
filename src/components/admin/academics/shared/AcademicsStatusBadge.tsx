import { cn } from "@/lib/utils";
import type { AcademicsStatusTone } from "@/components/admin/academics/shared/types";

export default function AcademicsStatusBadge({
  children,
  tone = "primary",
  className,
}: {
  children: React.ReactNode;
  tone?: AcademicsStatusTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
        tone === "success" && "bg-emerald-100 text-emerald-700",
        tone === "warning" && "bg-amber-100 text-amber-700",
        tone === "danger" && "bg-rose-100 text-rose-700",
        tone === "neutral" && "bg-zinc-100 text-zinc-600",
        tone === "primary" && "bg-sky-100 text-sky-700",
        className,
      )}
    >
      {children}
    </span>
  );
}
