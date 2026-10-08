"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  Cpu,
  Copy,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import SketchCard from "@/components/admin/common/SketchCard";
import MetricStrip from "@/components/admin/attendance/MetricStrip";
import { TableSkeleton } from "@/components/ui/Skeletons";
import { useAuth } from "@/context/AuthContext";
import {
  AVAILABILITY_META,
  DEVICE_TYPE_LABEL,
  DIRECTION_LABEL,
  deleteDevice,
  getDeviceHealth,
  getDevice,
  getDevices,
  regenerateDeviceKey,
  registerDevice,
  relativeSince,
  updateDevice,
  type Device,
  type DeviceDirection,
  type DeviceHealth,
  type DeviceHealthRow,
  type DeviceType,
  type DeviceWithLogs,
} from "@/lib/devices";

const HEALTH_POLL_MS = 20_000;
const DEVICE_TYPES: DeviceType[] = [
  "EDGE_DEVICE",
  "BIOMETRIC_SCANNER",
  "CAMERA",
  "OTHER",
];
const DIRECTIONS: DeviceDirection[] = ["IN", "OUT", "BIDIRECTIONAL"];

export default function DevicesManagementSketch({
  tenantId,
}: { tenantId?: string } = {}) {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const isAdmin = user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";

  const [devices, setDevices] = useState<Device[]>([]);
  const [health, setHealth] = useState<DeviceHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [showRegister, setShowRegister] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [freshKey, setFreshKey] = useState<{
    name: string;
    key: string;
  } | null>(null);

  // Device management is admin-only.
  useEffect(() => {
    if (!authLoading && user && !isAdmin) router.replace("/attendance");
  }, [authLoading, user, isAdmin, router]);

  const loadDevices = useCallback(async () => {
    const [list, h] = await Promise.all([
      getDevices(tenantId).catch(() => []),
      getDeviceHealth(tenantId).catch(() => null),
    ]);
    setDevices(list);
    setHealth(h);
  }, [tenantId]);

  useEffect(() => {
    Promise.all([
      getDevices(tenantId).catch(() => []),
      getDeviceHealth(tenantId).catch(() => null),
    ])
      .then(([list, h]) => {
        setDevices(list);
        setHealth(h);
      })
      .finally(() => setLoading(false));
  }, [tenantId]);

  // Live-ish network status.
  useEffect(() => {
    const t = setInterval(() => {
      getDeviceHealth(tenantId)
        .then((h) => h && setHealth(h))
        .catch(() => undefined);
    }, HEALTH_POLL_MS);
    return () => clearInterval(t);
  }, [tenantId]);

  const healthById = useMemo(() => {
    const m = new Map<string, DeviceHealthRow>();
    health?.devices.forEach((d) => m.set(d.id, d));
    return m;
  }, [health]);

  const rollup = health?.rollup;

  if (!authLoading && user && !isAdmin) {
    return (
      <p className="body-font py-16 text-center text-sm text-zinc-400">
        Device management is available to administrators only.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title="Devices"
        subtitle="Smart-attendance scanners on the school network. Register a device to issue its API key, then monitor availability here."
        breadcrumbs={["Attendance", "Devices"]}
        actions={
          <button
            onClick={() => setShowRegister(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#427AB5] px-3 py-2 body-font text-xs font-semibold text-white hover:opacity-90"
          >
            <Plus size={13} /> Register device
          </button>
        }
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
            No devices registered yet. Register your first scanner to start
            smart attendance.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table
              className="w-full body-font text-sm"
              style={{ minWidth: "720px" }}
            >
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
                    <tr
                      key={d.id}
                      onClick={() => setOpenId(d.id)}
                      className="cursor-pointer border-b border-zinc-100 text-[#1A1020] hover:bg-zinc-50/70"
                    >
                      <td className="px-3 py-2.5">
                        <p className="font-semibold">{d.name}</p>
                        <p className="text-xs text-zinc-400">
                          {DEVICE_TYPE_LABEL[d.deviceType]}
                          {d.location ? ` · ${d.location}` : ""} ·{" "}
                          {DIRECTION_LABEL[d.direction]}
                        </p>
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-semibold ${meta.tone}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${meta.dot}`}
                          />
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-zinc-500">
                        {relativeSince(h?.lastSeenAt ?? d.lastSeenAt)}
                      </td>
                      <td className="px-3 py-2.5 text-zinc-500">
                        {d.ipAddress ?? "—"}
                        {d.networkName ? (
                          <span className="text-zinc-400">
                            {" "}
                            · {d.networkName}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5 text-right text-zinc-500">
                        {h?.scansLastHour ?? 0}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-semibold ${
                          (h?.unknownCardRateLastHour ?? 0) > 20
                            ? "text-rose-600"
                            : "text-zinc-400"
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

      {showRegister && (
        <RegisterModal
          onClose={() => setShowRegister(false)}
          onDone={(name, key) => {
            setShowRegister(false);
            setFreshKey({ name, key });
            void loadDevices();
          }}
          tenantId={tenantId}
        />
      )}

      {freshKey && (
        <ApiKeyModal
          name={freshKey.name}
          apiKey={freshKey.key}
          onClose={() => setFreshKey(null)}
        />
      )}

      {openId && (
        <DeviceDrawer
          deviceId={openId}
          onClose={() => setOpenId(null)}
          onChanged={() => void loadDevices()}
          onNewKey={(name, key) => setFreshKey({ name, key })}
          tenantId={tenantId}
        />
      )}
    </div>
  );
}

/* ─── register drawer ────────────────────────────────────────────────────── */

function RegisterModal({
  onClose,
  onDone,
  tenantId,
}: {
  onClose: () => void;
  onDone: (name: string, apiKey: string) => void;
  tenantId?: string;
}) {
  const [name, setName] = useState("");
  const [deviceType, setDeviceType] = useState<DeviceType>("EDGE_DEVICE");
  const [location, setLocation] = useState("");
  const [direction, setDirection] = useState<DeviceDirection>("BIDIRECTIONAL");
  const [heartbeat, setHeartbeat] = useState(60);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!name.trim()) {
      setError("Give the device a name.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const created = await registerDevice(
        {
          name: name.trim(),
          deviceType,
          location: location.trim() || undefined,
          direction,
          heartbeatIntervalSec: heartbeat,
        },
        tenantId,
      );
      onDone(created.name, created.apiKeyPlain);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not register the device.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <DrawerShell
      title="Register device"
      subtitle="A new API key is issued once the device is saved."
      onClose={onClose}
    >
      <div className="space-y-3.5">
        <Field label="Name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Main Gate Reader"
            className={inputCls}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <select
              value={deviceType}
              onChange={(e) => setDeviceType(e.target.value as DeviceType)}
              className={inputCls}
            >
              {DEVICE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {DEVICE_TYPE_LABEL[t]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Direction">
            <select
              value={direction}
              onChange={(e) => setDirection(e.target.value as DeviceDirection)}
              className={inputCls}
            >
              {DIRECTIONS.map((d) => (
                <option key={d} value={d}>
                  {DIRECTION_LABEL[d]}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Location">
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Main entrance"
              className={inputCls}
            />
          </Field>
          <Field label="Heartbeat (seconds)">
            <input
              type="number"
              min={15}
              max={3600}
              value={heartbeat}
              onChange={(e) => setHeartbeat(Number(e.target.value) || 60)}
              className={inputCls}
            />
          </Field>
        </div>
        {error && (
          <p className="body-font text-xs font-medium text-rose-600">{error}</p>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button
            onClick={onClose}
            className="rounded-xl border border-zinc-200 px-3.5 py-2 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#427AB5] px-3.5 py-2 body-font text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving && <Loader2 size={13} className="animate-spin" />}
            Register
          </button>
        </div>
      </div>
    </DrawerShell>
  );
}

/* ─── one-time API key modal ─────────────────────────────────────────────── */

function ApiKeyModal({
  name,
  apiKey,
  onClose,
}: {
  name: string;
  apiKey: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <DrawerShell
      title={`API key — ${name}`}
      subtitle="Shown once — copy it now."
      onClose={onClose}
    >
      <p className="body-font text-xs leading-5 text-zinc-500">
        Copy this now. It is shown <strong>once</strong>. Configure it on the
        device as its{" "}
        <code className="rounded bg-zinc-100 px-1">X-API-Key</code> header.
        Rotate it from the device panel if it is ever exposed.
      </p>
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5">
        <code className="flex-1 break-all body-font text-xs text-[#1A1020]">
          {apiKey}
        </code>
        <button
          onClick={() => {
            void navigator.clipboard?.writeText(apiKey);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white border border-zinc-200 px-2 py-1.5 body-font text-[11px] font-semibold text-zinc-600 hover:bg-zinc-50"
        >
          <Copy size={12} />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className="mt-4 flex justify-end">
        <button
          onClick={onClose}
          className="rounded-xl bg-[#427AB5] px-3.5 py-2 body-font text-xs font-semibold text-white hover:opacity-90"
        >
          Done
        </button>
      </div>
    </DrawerShell>
  );
}

/* ─── device detail drawer ──────────────────────────────────────────────── */

function DeviceDrawer({
  deviceId,
  onClose,
  onChanged,
  onNewKey,
  tenantId,
}: {
  deviceId: string;
  onClose: () => void;
  onChanged: () => void;
  onNewKey: (name: string, key: string) => void;
  tenantId?: string;
}) {
  const [device, setDevice] = useState<DeviceWithLogs | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(() => {
    getDevice(deviceId, tenantId)
      .then(setDevice)
      .catch(() => setDevice(null));
  }, [deviceId, tenantId]);

  useEffect(() => {
    reload();
  }, [reload]);

  async function act(fn: () => Promise<unknown>) {
    setBusy(true);
    try {
      await fn();
      reload();
      onChanged();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
      <div className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="atlas-font text-lg font-black text-[#1A1020]">
              {device?.name ?? "Device"}
            </p>
            {device && (
              <p className="body-font text-xs text-zinc-400">
                {DEVICE_TYPE_LABEL[device.deviceType]} ·{" "}
                {DIRECTION_LABEL[device.direction]}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100"
          >
            <X size={16} />
          </button>
        </div>

        {!device ? (
          <p className="mt-8 body-font text-sm text-zinc-400">Loading…</p>
        ) : (
          <>
            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 body-font text-xs">
              <Meta label="Status" value={device.status} />
              <Meta
                label="Last seen"
                value={relativeSince(device.lastSeenAt)}
              />
              <Meta
                label="Heartbeat"
                value={`${device.heartbeatIntervalSec}s`}
              />
              <Meta
                label="Last heartbeat"
                value={relativeSince(device.lastHeartbeatAt)}
              />
              <Meta label="IP" value={device.ipAddress ?? "—"} />
              <Meta label="MAC" value={device.macAddress ?? "—"} />
              <Meta label="Network" value={device.networkName ?? "—"} />
              <Meta label="Firmware" value={device.firmwareVersion ?? "—"} />
              <Meta label="Location" value={device.location ?? "—"} />
              <Meta
                label="Watched"
                value={device.expectedOnline ? "Yes" : "No"}
              />
            </dl>

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                disabled={busy}
                onClick={() =>
                  act(async () => {
                    const r = await regenerateDeviceKey(device.id, tenantId);
                    onNewKey(r.name, r.apiKeyPlain);
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
              >
                <RefreshCw size={12} /> Rotate key
              </button>
              {device.status === "SUSPENDED" ? (
                <button
                  disabled={busy}
                  onClick={() =>
                    act(() =>
                      updateDevice(device.id, { status: "INACTIVE" }, tenantId),
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                >
                  Unsuspend
                </button>
              ) : (
                <button
                  disabled={busy}
                  onClick={() =>
                    act(() =>
                      updateDevice(device.id, { status: "SUSPENDED" }, tenantId),
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-amber-700 hover:bg-amber-50"
                >
                  Suspend
                </button>
              )}
              <button
                disabled={busy}
                onClick={() =>
                  act(() =>
                    updateDevice(
                      device.id,
                      { expectedOnline: !device.expectedOnline },
                      tenantId,
                    ),
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
              >
                {device.expectedOnline ? "Stop watching" : "Watch"}
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  if (
                    window.confirm(
                      `Delete "${device.name}"? Its API key stops working immediately.`,
                    )
                  ) {
                    void act(async () => {
                      await deleteDevice(device.id, tenantId);
                      onClose();
                    });
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-1.5 body-font text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 size={12} /> Delete
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ─── small shared bits ─────────────────────────────────────────────────── */

const inputCls =
  "mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-[#1A1020] outline-none focus:border-[#427AB5] focus:ring-2 focus:ring-[#427AB5]/10";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block body-font text-xs font-semibold text-zinc-600">
      {label}
      {children}
    </label>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-zinc-400">{label}</dt>
      <dd className="font-semibold text-[#1A1020]">{value}</dd>
    </div>
  );
}

function DrawerShell({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
      <div className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h3 className="atlas-font text-lg font-black text-[#1A1020]">
              {title}
            </h3>
            {subtitle && (
              <p className="body-font text-xs text-zinc-400">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100"
          >
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
