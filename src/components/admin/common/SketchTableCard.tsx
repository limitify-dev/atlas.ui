import type { ReactNode } from "react";
import SketchCard from "@/components/admin/common/SketchCard";
import { TableSkeleton } from "@/components/ui/Skeletons";

export default function SketchTableCard({
  title,
  columns,
  rows,
  minWidth = "720px",
  loading = false,
}: {
  title: string;
  columns: string[];
  rows: ReactNode[][];
  minWidth?: string;
  loading?: boolean;
}) {
  return (
    <SketchCard title={title} className="bg-white border border-zinc-200/70">
      {loading ? (
        <TableSkeleton columns={columns.length} minWidth={minWidth} />
      ) : (
      <div className="overflow-x-auto">
        <table className="w-full body-font text-sm" style={{ minWidth }}>
          <thead>
            <tr className="text-left text-zinc-400">
              {columns.map((column) => (
                <th key={column} className="px-4 py-3 font-medium">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                className="border-t border-zinc-100 text-[#1A1020]"
              >
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className="px-4 py-3 align-middle">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </SketchCard>
  );
}
