"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import SketchCard from "@/components/admin/common/SketchCard";

export default function StudioAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      api.get("/platform-analytics/growth"),
      api.get("/platform-analytics/health"),
      api.get("/platform-analytics/recent-activity"),
    ]).then(([growthRes, healthRes, activityRes]) => {
      setData({
        growth:   growthRes.status   === "fulfilled" ? growthRes.value.data   : null,
        health:   healthRes.status   === "fulfilled" ? healthRes.value.data   : null,
        activity: activityRes.status === "fulfilled" ? activityRes.value.data : [],
      });
    }).finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">Platform Analytics</h1>
        <p className="body-font mt-0.5 text-sm text-zinc-500">Tenant growth, platform health, and recent activity.</p>
      </div>

      {isLoading ? (
        <p className="py-8 text-center body-font text-sm text-zinc-400">Loading analytics…</p>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          <SketchCard title="Platform Health" className="bg-white rounded-2xl">
            {data?.health ? (
              <div className="space-y-2">
                {Object.entries(data.health).map(([key, val]) => (
                  <div key={key} className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2">
                    <span className="body-font text-xs text-zinc-600 capitalize">{key.replace(/([A-Z])/g, " $1")}</span>
                    <span className="body-font text-xs font-semibold text-[#1A1020]">{String(val)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="body-font text-sm text-zinc-400">No data available.</p>
            )}
          </SketchCard>

          <SketchCard title="Recent Activity" className="bg-white rounded-2xl">
            {Array.isArray(data?.activity) && data.activity.length > 0 ? (
              <div className="space-y-2">
                {data.activity.slice(0, 8).map((item: any, i: number) => (
                  <div key={i} className="rounded-lg bg-zinc-50 px-3 py-2">
                    <p className="body-font text-xs font-medium text-[#1A1020]">{item.description || item.action}</p>
                    <p className="body-font text-[10px] text-zinc-400 mt-0.5">
                      {item.tenantName || ""} · {new Date(item.createdAt || item.timestamp).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="body-font text-sm text-zinc-400">No recent activity.</p>
            )}
          </SketchCard>
        </div>
      )}
    </div>
  );
}
