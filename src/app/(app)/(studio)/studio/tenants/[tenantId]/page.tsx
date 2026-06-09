"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Building2 } from "lucide-react";
import { api } from "@/lib/api";
import SketchCard from "@/components/admin/common/SketchCard";

export default function TenantDetailPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const [tenant, setTenant] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [subscription, setSubscription] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      api.get(`/tenants/${tenantId}`),
      api.get(`/tenants/${tenantId}/stats`),
      api.get(`/subscriptions/${tenantId}`),
    ]).then(([tenantRes, statsRes, subRes]) => {
      if (tenantRes.status === "fulfilled") setTenant(tenantRes.value.data);
      if (statsRes.status === "fulfilled") setStats(statsRes.value.data);
      if (subRes.status === "fulfilled") setSubscription(subRes.value.data);
    }).finally(() => setIsLoading(false));
  }, [tenantId]);

  if (isLoading) return <p className="py-8 text-center body-font text-sm text-zinc-400">Loading tenant…</p>;
  if (!tenant) return <p className="py-8 text-center body-font text-sm text-zinc-400">Tenant not found.</p>;

  return (
    <div className="space-y-5">
      <Link href="/studio/tenants" className="inline-flex items-center gap-1 body-font text-sm text-zinc-600 hover:text-zinc-900">
        <ArrowLeft size={14} /> Back to Tenants
      </Link>

      <div className="flex items-center gap-3">
        {tenant.logo ? (
          <img src={tenant.logo} alt="" className="h-10 w-10 rounded-lg object-cover" />
        ) : (
          <div className="h-10 w-10 rounded-lg bg-zinc-100 flex items-center justify-center">
            <Building2 size={20} className="text-zinc-400" />
          </div>
        )}
        <div>
          <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">{tenant.name}</h1>
          <p className="body-font text-sm text-zinc-400 font-mono">{tenant.slug}</p>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <SketchCard title="Details" className="bg-white rounded-2xl">
          <div className="space-y-2 body-font text-sm">
            {[
              ["Timezone", tenant.timezone || "—"],
              ["Brand Color", tenant.brandColor || "—"],
              ["Created", new Date(tenant.createdAt).toLocaleDateString()],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2">
                <span className="text-zinc-500">{label}</span>
                <span className="font-medium text-[#1A1020]">{value}</span>
              </div>
            ))}
          </div>
        </SketchCard>

        <SketchCard title="Usage Stats" className="bg-white rounded-2xl">
          {stats ? (
            <div className="space-y-2 body-font text-sm">
              {Object.entries(stats).map(([key, val]) => (
                <div key={key} className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2">
                  <span className="text-zinc-500 capitalize">{key.replace(/([A-Z])/g, " $1")}</span>
                  <span className="font-medium text-[#1A1020]">{String(val)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="body-font text-sm text-zinc-400">No stats available.</p>
          )}
        </SketchCard>

        {subscription && (
          <SketchCard title="Subscription" className="bg-white rounded-2xl xl:col-span-2">
            <div className="grid gap-2 sm:grid-cols-4 body-font text-sm">
              {[
                ["Plan", subscription.plan],
                ["Status", subscription.status],
                ["Expires", new Date(subscription.endDate).toLocaleDateString()],
                ["Max Students", subscription.maxStudents || "Unlimited"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg bg-zinc-50 px-3 py-2">
                  <p className="text-zinc-400 text-xs">{label}</p>
                  <p className="font-semibold text-[#1A1020] mt-0.5">{value}</p>
                </div>
              ))}
            </div>
          </SketchCard>
        )}
      </div>
    </div>
  );
}
