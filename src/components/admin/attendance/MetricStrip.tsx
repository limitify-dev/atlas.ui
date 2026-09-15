import type { LucideIcon } from "lucide-react";

/**
 * The portal's standard metric row — one joined, hairline-divided panel
 * (matches the admin dashboard's MetricCards). Use across the Attendance
 * module instead of individually bordered stat cards.
 */

export interface Metric {
  label: string;
  value: string | number;
  note?: string;
  icon: LucideIcon;
  /** e.g. "bg-emerald-50 text-emerald-700" */
  iconStyle: string;
}

// Tailwind needs these class strings to appear literally.
const XL_COLS: Record<number, string> = {
  1: "xl:grid-cols-1",
  2: "xl:grid-cols-2",
  3: "xl:grid-cols-3",
  4: "xl:grid-cols-4",
};

export default function MetricStrip({
  items,
  loading = false,
}: {
  items: Metric[];
  loading?: boolean;
}) {
  const cols = XL_COLS[Math.min(items.length, 4)] ?? "xl:grid-cols-4";
  return (
    <section className="overflow-hidden rounded-3xl bg-linear-to-b from-white to-[#F7FAFF]">
      <div className={`grid gap-px bg-zinc-200/70 sm:grid-cols-2 ${cols}`}>
        {items.map((m) => (
          <div
            key={m.label}
            className="bg-linear-to-b from-white to-[#F7FAFF] p-4 sm:p-5"
          >
            <p className="body-font text-sm text-zinc-500">{m.label}</p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div>
                <p className="atlas-font text-3xl font-black tracking-tight text-[#1A1020]">
                  {loading ? "—" : m.value}
                </p>
                <p className="body-font mt-1 text-xs text-zinc-400">
                  {loading ? "Loading current data…" : (m.note ?? " ")}
                </p>
              </div>
              <div
                className={`inline-flex h-10 w-10 items-center justify-center rounded-full ${m.iconStyle}`}
              >
                <m.icon size={18} strokeWidth={2.1} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
