import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

interface AcademicsSectionHeaderProps {
  title: string;
  subtitle: string;
  breadcrumbs: string[];
  actions?: ReactNode;
}

export default function AcademicsSectionHeader({
  title,
  subtitle,
  breadcrumbs,
  actions,
}: AcademicsSectionHeaderProps) {
  return (
    <header className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 body-font">
        {breadcrumbs.map((crumb, index) => (
          <div key={crumb + index} className="inline-flex items-center gap-2">
            {index > 0 ? (
              <ChevronRight size={12} className="text-zinc-300" />
            ) : null}
            <span>{crumb}</span>
          </div>
        ))}
      </div>

      <div className=" bg-white">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">
              {title}
            </h1>
            <p className="mt-2 max-w-3xl body-font text-sm text-zinc-500">
              {subtitle}
            </p>
          </div>
          {actions ? (
            <div className="flex items-center gap-2">{actions}</div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
