"use client";

import { Sparkles } from "lucide-react";

/**
 * Blurs its children and shows a centered "feature is upcoming" message.
 * Used to tease modules that aren't ready yet (Compliance, Reports).
 */
export default function ComingSoonOverlay({
  children,
  title = "Coming soon",
  message = "This feature is upcoming and will be available shortly.",
}: {
  children: React.ReactNode;
  title?: string;
  message?: string;
}) {
  return (
    <div className="relative h-full overflow-hidden">
      <div className="pointer-events-none select-none blur-[6px]" aria-hidden="true">
        {children}
      </div>
      <div className="absolute inset-0 z-10 flex items-center justify-center px-4">
        <div className="max-w-sm rounded-2xl border border-zinc-200 bg-white/85 px-6 py-6 text-center shadow-xl backdrop-blur-md">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF4FB] text-[#406AAF]">
            <Sparkles size={18} />
          </div>
          <p className="atlas-font text-base font-black tracking-tight text-[#1A1020]">
            {title}
          </p>
          <p className="body-font mt-1.5 text-sm text-zinc-500">{message}</p>
          <span className="mt-3 inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 body-font text-[11px] font-semibold text-amber-700">
            Upcoming feature
          </span>
        </div>
      </div>
    </div>
  );
}
