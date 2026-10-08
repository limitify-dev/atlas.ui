"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, Cpu, Wifi, WifiOff } from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import MetricStrip from "@/components/admin/attendance/MetricStrip";
import { TableSkeleton } from "@/components/ui/Skeletons";
import {
  AVAILABILITY_META,
  DEVICE_TYPE_LABEL,
  DIRECTION_LABEL,
  getDeviceHealth,
  getDevices,
  relativeSince,
  type Device,
  type DeviceHealth,
  type DeviceHealthRow,
} from "@/lib/devices";

const HEALTH_POLL_MS = 20_000;

/**
 * Read-only view of a tenant's attendance scanners — status and network
 * health only. Registering, pairing and deleting devices is now Studio-only,
 * operated by a super-admin on behalf of the tenant.
 */
export default function DevicesReadOnlyView() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [health, setHealth] = useState<DeviceHealth | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getDevices().catch(() => []), getDeviceHealth().catch(() => null)])
      .then(([list, h]) => {
        setDevices(list);
        setHealth(h);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      getDeviceHealth()
        .then((h) => h && setHealth(h))
        .catch(() => undefined);
    }, HEALTH_POLL_MS);
    return () => clearInterval(t);
  }, []);

  const healthById = useMemo(() => {
    const m = new Map<string, DeviceHealthRow>();
    health?.devices.forEach((d) => m.set(d.id, d));
    return m;
  }, [health]);

  const rollup = health?.rollup;

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Devices"
        subtitle="Read-only — smart-attendance scanners on the school network. Registration and pairing are managed by Atlas Studio."
        breadcrumbs={["Attendance", "Devices"]}
      />

      <MetricStrip
        loading={loading}
        items={[
          {
            label: "Online",
            value: rollup?.online ?? 0,
            icon: Wifi,
            iconStyle: "bg-emerald-50 text-emerald-700",
          },
          {
            label: "Degraded",
            value: rollup?.degraded ?? 0,
            icon: Activity,
            iconStyle: "bg-amber-50 text-amber-700",
          },
          {
            label: "Offline",
            value: (rollup?.offline ?? 0) + (rollup?.neverConnected ?? 0),
            icon: WifiOff,
            iconStyle: "bg-rose-50 text-rose-700",
          },
          {
            label: "Scans / hour",
            value: rollup?.scansLastHour ?? 0,
            icon: Cpu,
            iconStyle: "bg-sky-50 text-sky-700",
          },
        ]}
      />

      <SketchCard className="bg-white border border-zinc-200/70">
        {loading ? (
          <TableSkeleton columns={6} minWidth="720px" />
        ) : devices.length === 0 ? (
          <p className="body-font text-sm text-zinc-400 py-10 text-center">
            No devices registered yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full body-font text-sm" style={{ minWidth: "720px" }}>
              <thead>
                <tr className="border-b border-zinc-200 text-left text-zinc-400">
                  <th className="px-3 py-2 font-medium">Device</th>
                  <th className="px-3 py-2 font-medium">Availability</th>
                  <th className="px-3 py-2 font-medium">Last seen</th>
                  <th className="px-3 py-2 font-medium">Network</th>
                  <th className="px-3 py-2 text-right font-medium">Scans/hr</th>
                  <th className="px-3 py-2 text-right font-medium">Unknown</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((d) => {
                  const h = healthById.get(d.id);
                  const avail = h?.availability ?? "INACTIVE";
                  const meta = AVAILABILITY_META[avail];
                  return (
                    <tr key={d.id} className="border-b border-zinc-100 text-[#1A1020]">
                      <td className="px-3 py-2.5">
                        <p className="font-semibold">{d.name}</p>
                        <p className="text-xs text-zinc-400">
                          {DEVICE_TYPE_LABEL[d.deviceType]}
                          {d.location ? ` · ${d.location}` : ""} · {DIRECTION_LABEL[d.direction]}
                        </p>
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-semibold ${meta.tone}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-zinc-500">
                        {relativeSince(h?.lastSeenAt ?? d.lastSeenAt)}
                      </td>
                      <td className="px-3 py-2.5 text-zinc-500">
                        {d.ipAddress ?? "—"}
                        {d.networkName ? (
                          <span className="text-zinc-400"> · {d.networkName}</span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5 text-right text-zinc-500">
                        {h?.scansLastHour ?? 0}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-semibold ${
                          (h?.unknownCardRateLastHour ?? 0) > 20 ? "text-rose-600" : "text-zinc-400"
                        }`}
                      >
                        {h?.unknownCardRateLastHour ?? 0}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SketchCard>
    </div>
  );
}
