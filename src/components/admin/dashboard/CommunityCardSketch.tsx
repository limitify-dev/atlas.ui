import {
  ArrowUpRight,
  CalendarCheck2,
  CircleDollarSign,
  MessageSquareText,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";

export default function CommunityCardSketch() {
  const actions = [
    { label: "Review payments", href: "/finance/outstanding", Icon: CircleDollarSign },
    { label: "Mark attendance", href: "/academics/attendance", Icon: CalendarCheck2 },
    { label: "View discipline", href: "/academics/discipline", Icon: ShieldCheck },
    { label: "Open messages", href: "/messages", Icon: MessageSquareText },
  ];

  return (
    <section className="rounded-2xl border border-zinc-200/80 bg-white p-4">
      <h3 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">
        Quick actions
      </h3>
      <p className="body-font mt-1 text-xs text-zinc-500">
        Jump directly to common admin tasks.
      </p>
      <div className="mt-4 space-y-1">
        {actions.map(({ label, href, Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-center justify-between rounded-xl px-2.5 py-2.5 hover:bg-[#F7F9FC]"
          >
            <span className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF4FC] text-[#406AAF]">
                <Icon size={15} />
              </span>
              <span className="body-font text-xs font-semibold text-zinc-700">
                {label}
              </span>
            </span>
            <ArrowUpRight size={14} className="text-zinc-300 group-hover:text-[#406AAF]" />
          </Link>
        ))}
      </div>
    </section>
  );
}
