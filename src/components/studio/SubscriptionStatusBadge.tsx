import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Ban,
} from "lucide-react";
import type { SubStatus } from "@/lib/billing";

export const SUBSCRIPTION_STATUS_CONFIG: Record<
  SubStatus,
  { label: string; bg: string; text: string; icon: typeof CheckCircle2 }
> = {
  ACTIVE: {
    label: "Active",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    icon: CheckCircle2,
  },
  EXPIRING_SOON: {
    label: "Expiring Soon",
    bg: "bg-amber-50",
    text: "text-amber-700",
    icon: Clock,
  },
  EXPIRED: {
    label: "Expired",
    bg: "bg-rose-50",
    text: "text-rose-700",
    icon: AlertTriangle,
  },
  SUSPENDED: {
    label: "Suspended",
    bg: "bg-zinc-100",
    text: "text-zinc-500",
    icon: Ban,
  },
};

export function SubscriptionStatusBadge({
  status,
  className = "",
}: {
  status?: SubStatus | null;
  className?: string;
}) {
  const cfg = SUBSCRIPTION_STATUS_CONFIG[status ?? "EXPIRED"] ?? SUBSCRIPTION_STATUS_CONFIG.EXPIRED;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${cfg.bg} ${cfg.text} ${className}`}
    >
      <Icon size={10} strokeWidth={2.5} />
      {cfg.label}
    </span>
  );
}
