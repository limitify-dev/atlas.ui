/**
 * Device management client — smart-attendance scanning devices on the school
 * network (RFID gate readers, biometric scanners). Part of the standalone
 * Attendance module; backend `/devices` (admin-only, tenant from token).
 *
 * A device's raw scans feed campus check-in (SchoolEntry). This client is for
 * provisioning devices and watching their network availability.
 */

import { api, studioScopedPath } from "./api";

export type DeviceType =
  | "EDGE_DEVICE"
  | "BIOMETRIC_SCANNER"
  | "CAMERA"
  | "OTHER";

export type DeviceStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | "OFFLINE";
export type DeviceDirection = "IN" | "OUT" | "BIDIRECTIONAL";

export type DeviceAvailability =
  | "ONLINE"
  | "DEGRADED"
  | "OFFLINE"
  | "NEVER"
  | "SUSPENDED"
  | "INACTIVE";

export interface Device {
  id: string;
  name: string;
  deviceType: DeviceType;
  location: string | null;
  description: string | null;
  status: DeviceStatus;
  direction: DeviceDirection;
  lastSeenAt: string | null;
  lastHeartbeatAt: string | null;
  ipAddress: string | null;
  macAddress: string | null;
  networkName: string | null;
  firmwareVersion: string | null;
  expectedOnline: boolean;
  heartbeatIntervalSec: number;
  createdAt: string;
  updatedAt: string;
  _count?: { logs: number };
}

export interface DeviceWithLogs extends Device {
  logs: DeviceLog[];
}

export interface DeviceLog {
  id: string;
  action: string;
  description: string | null;
  ipAddress: string | null;
  createdAt: string;
}

export interface RegisteredDevice extends Device {
  /** Plain API key — returned only once, at registration / key rotation. */
  apiKeyPlain: string;
}

export interface DeviceHealthRow {
  id: string;
  name: string;
  deviceType: DeviceType;
  location: string | null;
  direction: DeviceDirection;
  status: DeviceStatus;
  availability: DeviceAvailability;
  lastSeenAt: string | null;
  lastHeartbeatAt: string | null;
  secondsSinceSeen: number | null;
  heartbeatIntervalSec: number;
  expectedOnline: boolean;
  ipAddress: string | null;
  macAddress: string | null;
  networkName: string | null;
  firmwareVersion: string | null;
  scansLastHour: number;
  unknownCardRateLastHour: number;
}

export interface DeviceHealth {
  generatedAt: string;
  rollup: {
    total: number;
    online: number;
    degraded: number;
    offline: number;
    neverConnected: number;
    suspended: number;
    inactive: number;
    scansLastHour: number;
  };
  devices: DeviceHealthRow[];
}

export async function getDevices(studioTenantId?: string): Promise<Device[]> {
  const res = await api.get<Device[]>(
    studioScopedPath("/devices", studioTenantId),
    undefined,
    { skipClientCache: true },
  );
  return Array.isArray(res.data) ? res.data : [];
}

export async function getDeviceHealth(studioTenantId?: string): Promise<DeviceHealth | null> {
  const res = await api.get<DeviceHealth>(
    studioScopedPath("/devices/health", studioTenantId),
    undefined,
    { skipClientCache: true },
  );
  return res.data ?? null;
}

export async function getDevice(id: string, studioTenantId?: string): Promise<DeviceWithLogs> {
  const res = await api.get<DeviceWithLogs>(
    studioScopedPath(`/devices/${id}`, studioTenantId),
    undefined,
    { skipClientCache: true },
  );
  return res.data;
}

export async function registerDevice(
  body: {
    name: string;
    deviceType: DeviceType;
    location?: string;
    description?: string;
    direction?: DeviceDirection;
    heartbeatIntervalSec?: number;
  },
  studioTenantId?: string,
): Promise<RegisteredDevice> {
  const res = await api.post<RegisteredDevice>(
    studioScopedPath("/devices/register", studioTenantId),
    body,
  );
  return res.data;
}

export async function updateDevice(
  id: string,
  body: {
    name?: string;
    location?: string;
    description?: string;
    status?: DeviceStatus;
    direction?: DeviceDirection;
    heartbeatIntervalSec?: number;
    expectedOnline?: boolean;
    networkName?: string;
  },
  studioTenantId?: string,
): Promise<Device> {
  const res = await api.put<Device>(
    studioScopedPath(`/devices/${id}`, studioTenantId),
    body,
  );
  return res.data;
}

export async function regenerateDeviceKey(
  id: string,
  studioTenantId?: string,
): Promise<RegisteredDevice> {
  const res = await api.post<RegisteredDevice>(
    studioScopedPath(`/devices/${id}/regenerate-key`, studioTenantId),
  );
  return res.data;
}

export async function deleteDevice(id: string, studioTenantId?: string): Promise<void> {
  await api.delete(studioScopedPath(`/devices/${id}`, studioTenantId));
}

/* ─── display helpers ─────────────────────────────────────────────────────── */

export const AVAILABILITY_META: Record<
  DeviceAvailability,
  { label: string; tone: string; dot: string }
> = {
  ONLINE: {
    label: "Online",
    tone: "bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-500",
  },
  DEGRADED: {
    label: "Degraded",
    tone: "bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
  },
  OFFLINE: {
    label: "Offline",
    tone: "bg-rose-50 text-rose-700",
    dot: "bg-rose-500",
  },
  NEVER: {
    label: "Never connected",
    tone: "bg-zinc-100 text-zinc-500",
    dot: "bg-zinc-400",
  },
  SUSPENDED: {
    label: "Suspended",
    tone: "bg-orange-50 text-orange-700",
    dot: "bg-orange-500",
  },
  INACTIVE: {
    label: "Inactive",
    tone: "bg-zinc-100 text-zinc-500",
    dot: "bg-zinc-400",
  },
};

export const DEVICE_TYPE_LABEL: Record<DeviceType, string> = {
  EDGE_DEVICE: "Edge device",
  BIOMETRIC_SCANNER: "Biometric scanner",
  CAMERA: "Camera",
  OTHER: "Other",
};

export const DIRECTION_LABEL: Record<DeviceDirection, string> = {
  IN: "Entry only",
  OUT: "Exit only",
  BIDIRECTIONAL: "Entry & exit",
};

export function relativeSince(iso: string | null): string {
  if (!iso) return "never";
  const secs = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.round(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.round(secs / 3600)}h ago`;
  return `${Math.round(secs / 86400)}d ago`;
}
