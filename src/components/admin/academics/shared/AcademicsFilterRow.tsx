import { Filter } from "lucide-react";
import type { AcademicsFilterOption } from "@/components/admin/academics/shared/types";

interface AcademicsFilterRowProps {
  filters: { label: string; options: AcademicsFilterOption[] }[];
}

export default function AcademicsFilterRow({
  filters,
}: AcademicsFilterRowProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-500 body-font">
        <Filter size={12} /> Filters
      </span>
      {filters.map((filter) => (
        <label key={filter.label} className="inline-flex items-center gap-1.5 text-xs text-zinc-500 body-font">
          <span>{filter.label}</span>
          <select className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-600 outline-none focus:border-[#427AB5]">
            {filter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}
