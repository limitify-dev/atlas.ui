import { ChevronRight } from "lucide-react";

interface AcademicsPageScaffoldProps {
  title: string;
  subtitle: string;
  breadcrumbs: string[];
  highlights: { label: string; value: string; tone?: "indigo" | "peach" | "mint" }[];
}

const toneMap = {
  indigo: "bg-[#FFE8BE] text-[#406AAF]",
  peach: "bg-[#FFE8BE] text-[#406AAF]",
  mint: "bg-[#FFE8BE] text-[#427AB5]",
};

export default function AcademicsPageScaffold({
  title,
  subtitle,
  breadcrumbs,
  highlights,
}: AcademicsPageScaffoldProps) {
  return (
    <div className="space-y-5">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 body-font">
          {breadcrumbs.map((crumb, index) => (
            <div key={crumb + index} className="inline-flex items-center gap-2">
              {index > 0 && <ChevronRight size={12} className="text-zinc-300" />}
              <span>{crumb}</span>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 sm:p-5">
          <h1 className="atlas-font text-2xl font-black tracking-tight text-[#1A1020]">
            {title}
          </h1>
          <p className="mt-2 max-w-3xl body-font text-sm text-zinc-500">
            {subtitle}
          </p>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {highlights.map((item) => {
          const toneClass = toneMap[item.tone ?? "indigo"];
          return (
            <article
              key={item.label}
              className="rounded-xl border border-zinc-200/80 bg-white p-4"
            >
              <p className="body-font text-xs text-zinc-400">{item.label}</p>
              <div className="mt-2 inline-flex rounded-full px-2.5 py-1">
                <span className={`body-font text-xs font-semibold ${toneClass}`}>
                  {item.value}
                </span>
              </div>
            </article>
          );
        })}
      </div>

      <section className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/70 p-5 sm:p-6">
        <h2 className="atlas-font text-lg font-black tracking-tight text-[#1A1020]">
          Sketch Area
        </h2>
        <p className="mt-2 body-font text-sm text-zinc-500">
          This section is intentionally left as a clean placeholder for the
          next phase implementation of module-specific components.
        </p>
      </section>
    </div>
  );
}
