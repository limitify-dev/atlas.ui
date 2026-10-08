"use client";

import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import DevicesManagementSketch from "@/components/admin/attendance/DevicesManagementSketch";

export default function StudioTenantDevicesPage() {
  const { tenantId } = useParams<{ tenantId: string }>();

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <a
        href={`/studio/tenants/${tenantId}`}
        className="inline-flex items-center gap-1.5 body-font text-xs text-zinc-400 hover:text-zinc-700 transition-colors"
      >
        <ArrowLeft size={12} /> Tenant
      </a>
      <DevicesManagementSketch tenantId={tenantId} />
    </div>
  );
}
