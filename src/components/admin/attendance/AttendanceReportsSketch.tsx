"use client";

import { useState } from "react";
import {
  Building2,
  Download,
  Eye,
  FileSpreadsheet,
  Landmark,
  Loader2,
  X,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import {
  getDistrictReportPreview,
  getSchoolReportPreview,
  parseMerges,
  type PreviewModel,
  type PreviewSheet,
} from "@/lib/attendance-reports";

function today() {
  return new Date().toISOString().slice(0, 10);
}

/** Kick off an authenticated file download through the API proxy. */
function download(path: string) {
  window.open(`/api/atlas${path}`, "_blank", "noopener");
}

type Preview = { title: string; model: PreviewModel } | null;

export default function AttendanceReportsSketch() {
  const [schoolDate, setSchoolDate] = useState(today());
  const [districtDate, setDistrictDate] = useState(today());
  const [preview, setPreview] = useState<Preview>(null);
  const [busy, setBusy] = useState<"" | "school" | "district">("");

  async function previewSchool() {
    setBusy("school");
    try {
      const model = await getSchoolReportPreview(schoolDate);
      setPreview({ title: `School attendance — ${schoolDate}`, model });
    } catch {
      setPreview(null);
    } finally {
      setBusy("");
    }
  }

  async function previewDistrict() {
    setBusy("district");
    try {
      const model = await getDistrictReportPreview(districtDate);
      setPreview({
        title: `District attendance — ${districtDate}`,
        model,
      });
    } catch {
      setPreview(null);
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Attendance Reports"
        subtitle="Single-day Excel returns of on-campus attendance. A student counts as reported when they have a campus check-in (present or late) that day."
        breadcrumbs={["Attendance", "Reports"]}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {/* School level */}
        <div className="flex flex-col rounded-2xl border border-zinc-200/70 bg-white p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#427AB5]/10 text-[#427AB5]">
              <Building2 size={18} />
            </span>
            <div>
              <h3 className="atlas-font text-base font-black text-[#1A1020]">
                School attendance return
              </h3>
              <p className="mt-1 body-font text-xs leading-5 text-zinc-500">
                One row per classroom — registered vs reported, by gender, with
                per-form subtotals and a grand total.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-end gap-3">
            <label className="body-font text-xs font-semibold text-zinc-600">
              Date
              <input
                type="date"
                value={schoolDate}
                max={today()}
                onChange={(e) => setSchoolDate(e.target.value)}
                className="mt-1 block rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-[#1A1020] outline-none focus:border-[#427AB5] focus:ring-2 focus:ring-[#427AB5]/10"
              />
            </label>
            <button
              onClick={previewSchool}
              disabled={busy !== ""}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
            >
              {busy === "school" ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Eye size={13} />
              )}
              Preview
            </button>
            <button
              onClick={() =>
                download(`/attendance/reports/school?date=${schoolDate}`)
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#427AB5] px-3.5 py-2.5 body-font text-xs font-semibold text-white hover:opacity-90"
            >
              <Download size={13} /> Download Excel
            </button>
          </div>

          <p className="mt-4 flex items-center gap-1.5 body-font text-[11px] text-zinc-400">
            <FileSpreadsheet size={12} /> school-attendance-{schoolDate}.xlsx
          </p>
        </div>

        {/* District level */}
        <div className="flex flex-col rounded-2xl border border-zinc-200/70 bg-white p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
              <Landmark size={18} />
            </span>
            <div>
              <h3 className="atlas-font text-base font-black text-[#1A1020]">
                District attendance return
              </h3>
              <p className="mt-1 body-font text-xs leading-5 text-zinc-500">
                This school&rsquo;s figures on a sheet per education-level
                category (Nursery / Primary / Secondary - Day / Secondary -
                Boarding, split by each student&rsquo;s own enrollment) plus a
                district-summary sheet. The district officer stacks one per
                school.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-end gap-3">
            <label className="body-font text-xs font-semibold text-zinc-600">
              Date
              <input
                type="date"
                value={districtDate}
                max={today()}
                onChange={(e) => setDistrictDate(e.target.value)}
                className="mt-1 block rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-[#1A1020] outline-none focus:border-[#427AB5] focus:ring-2 focus:ring-[#427AB5]/10"
              />
            </label>
            <button
              onClick={previewDistrict}
              disabled={busy !== ""}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
            >
              {busy === "district" ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Eye size={13} />
              )}
              Preview
            </button>
            <button
              onClick={() =>
                download(
                  `/attendance/reports/district?date=${districtDate}`,
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#427AB5] px-3.5 py-2.5 body-font text-xs font-semibold text-white hover:opacity-90"
            >
              <Download size={13} /> Download Excel
            </button>
          </div>

          <p className="mt-4 flex items-center gap-1.5 body-font text-[11px] text-zinc-400">
            <FileSpreadsheet size={12} /> district-attendance-{districtDate}
            .xlsx
          </p>
        </div>
      </div>

      {preview && (
        <ReportPreview
          title={preview.title}
          model={preview.model}
          onClose={() => setPreview(null)}
        />
      )}
    </div>
  );
}

/* ─── on-screen preview ─────────────────────────────────────────────────── */

// Only backgrounds + weight per role — the ink colour comes from the table
// (`text-zinc-800`, which the shared dark theme re-points to a light tone), so
// cells stay readable in both modes without relying on arbitrary-hex overrides.
// Fills use the standard palette so they're always generated.
const ROLE_CLS: Record<string, string> = {
  title: "text-center text-sm font-black",
  subtitle: "text-center font-bold",
  bold: "font-bold",
  groupHdr: "bg-sky-100 text-center font-bold dark:bg-sky-950/60",
  colHdr: "bg-sky-50 text-center font-bold dark:bg-sky-950/30",
  data: "",
  subtotal: "bg-orange-50 font-bold dark:bg-orange-950/40",
  grand: "bg-emerald-50 font-bold dark:bg-emerald-950/40",
};

function ReportPreview({
  title,
  model,
  onClose,
}: {
  title: string;
  model: PreviewModel;
  onClose: () => void;
}) {
  const [active, setActive] = useState(0);
  const sheet = model.sheets[active] ?? model.sheets[0];

  return (
    <div className="rounded-2xl border border-zinc-200/70 bg-white p-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="atlas-font text-base font-black text-[#1A1020]">
            Preview
          </h3>
          <p className="body-font text-xs text-zinc-400">{title}</p>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100"
        >
          <X size={16} />
        </button>
      </div>

      {model.sheets.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {model.sheets.map((s, i) => (
            <button
              key={s.name}
              onClick={() => setActive(i)}
              className={`rounded-lg px-2.5 py-1 body-font text-[11px] font-semibold transition ${
                i === active
                  ? "bg-[#427AB5] text-white"
                  : "border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      <SheetTable sheet={sheet} />
    </div>
  );
}

function SheetTable({ sheet }: { sheet: PreviewSheet }) {
  const { covered, spans } = parseMerges(sheet.merges);
  const width = Math.max(...sheet.rows.map((r) => r.length), 1);

  return (
    <div className="mt-4 overflow-x-auto">
      <table className="border-collapse body-font text-xs text-zinc-800">
        <tbody>
          {sheet.rows.map((row, r) => {
            const roleCls = ROLE_CLS[sheet.roles[r] ?? ""] ?? "";
            return (
              <tr key={r}>
                {Array.from({ length: width }).map((_, c) => {
                  if (covered.has(`${r},${c}`)) return null;
                  const span = spans.get(`${r},${c}`);
                  const v = row[c] ?? "";
                  return (
                    <td
                      key={c}
                      rowSpan={span?.rowSpan}
                      colSpan={span?.colSpan}
                      className={`whitespace-nowrap border border-zinc-200 px-2 py-1 ${
                        typeof v === "number" ? "text-right tabular-nums" : ""
                      } ${roleCls}`}
                    >
                      {v === "" ? " " : v}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
