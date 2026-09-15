/**
 * Attendance-report preview client. The same `/attendance/reports/{school,
 * district}` endpoints stream an .xlsx by default, or return this JSON model
 * with `?format=json` — used to render an on-screen preview before download.
 */

import { api } from "./api";

export interface PreviewSheet {
  name: string;
  /** Row-major cell values (numbers or strings; "" for blanks). */
  rows: (string | number)[][];
  /** One role per row: title | subtitle | bold | groupHdr | colHdr | data | subtotal | grand | "". */
  roles: string[];
  /** Merged ranges, e.g. "A1:K1". */
  merges: string[];
}

export interface PreviewModel {
  sheets: PreviewSheet[];
}

export async function getSchoolReportPreview(
  date: string,
): Promise<PreviewModel> {
  const res = await api.get<PreviewModel>(
    "/attendance/reports/school",
    { date, format: "json" },
    { skipClientCache: true },
  );
  return res.data;
}

export async function getDistrictReportPreview(
  date: string,
): Promise<PreviewModel> {
  const res = await api.get<PreviewModel>(
    "/attendance/reports/district",
    { date, format: "json" },
    { skipClientCache: true },
  );
  return res.data;
}

/* ─── merge helpers for rendering ────────────────────────────────────────── */

function refToCoords(ref: string): [col: number, row: number] {
  const m = /^([A-Z]+)(\d+)$/.exec(ref);
  if (!m) return [0, 0];
  let col = 0;
  for (const ch of m[1]) col = col * 26 + (ch.charCodeAt(0) - 64);
  return [col - 1, parseInt(m[2], 10) - 1];
}

export function parseMerges(merges: string[]): {
  covered: Set<string>;
  spans: Map<string, { rowSpan: number; colSpan: number }>;
} {
  const covered = new Set<string>();
  const spans = new Map<string, { rowSpan: number; colSpan: number }>();
  for (const m of merges) {
    const [a, b] = m.split(":");
    const [ac, ar] = refToCoords(a);
    const [bc, br] = refToCoords(b);
    spans.set(`${ar},${ac}`, {
      rowSpan: br - ar + 1,
      colSpan: bc - ac + 1,
    });
    for (let r = ar; r <= br; r += 1) {
      for (let c = ac; c <= bc; c += 1) {
        if (r === ar && c === ac) continue;
        covered.add(`${r},${c}`);
      }
    }
  }
  return { covered, spans };
}
