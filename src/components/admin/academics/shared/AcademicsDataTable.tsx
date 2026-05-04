import type { AcademicsTableColumn } from "@/components/admin/academics/shared/types";

interface AcademicsDataTableProps<T> {
  rows: T[];
  columns: AcademicsTableColumn<T>[];
  minWidth?: string;
  rowKey: (row: T, index: number) => string;
}

export default function AcademicsDataTable<T>({
  rows,
  columns,
  minWidth = "760px",
  rowKey,
}: AcademicsDataTableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full body-font text-sm" style={{ minWidth }}>
        <thead>
          <tr className="text-left text-zinc-400">
            {columns.map((column) => (
              <th key={column.key} className="px-4 py-3 font-medium">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={rowKey(row, index)} className="border-t border-zinc-100 text-[#1A1020]">
              {columns.map((column) => (
                <td key={column.key} className={column.className ?? "px-4 py-3"}>
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
