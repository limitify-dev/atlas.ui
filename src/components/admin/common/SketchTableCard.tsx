import type { ReactNode } from "react";
import SketchCard from "@/components/admin/common/SketchCard";

export default function SketchTableCard({
  title,
  columns,
  rows,
  minWidth = "720px",
}: {
  title: string;
  columns: string[];
  rows: ReactNode[][];
  minWidth?: string;
}) {
  return (
    <SketchCard title={title} className="bg-white border border-zinc-200/70">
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
    </SketchCard>
  );
}
