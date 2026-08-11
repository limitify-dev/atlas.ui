"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  Users,
  GraduationCap,
  TrendingUp,
  TrendingDown,
  Activity,
  AlertTriangle,
  Gauge,
  Zap,
  Timer,
  Bell,
} from "lucide-react";
import { api } from "@/lib/api";
import { formatCurrency } from "@/lib/billing";

interface GrowthMetric { current: number; previous: number; growth: number }
interface Growth { period: string; tenants: GrowthMetric; users: GrowthMetric; students: GrowthMetric }
interface TrendPoint { day: string; institutions: number; users: number }
interface RevenuePoint { month: string; revenue: number; subscriptions: number; trials: number }
interface Health {
  uptime: number;
  totalRequests24h: number;
  errorCount24h: number;
  criticalCount24h: number;
  requestsPerHour: number;
  avgResponseTime: number;
  errorRate: number;
}
interface Distribution { FREE: number; BASIC: number; PREMIUM: number; ENTERPRISE: number }
interface Alerts {
  expiringSubscriptions: { id: string; name: string; subscriptionPlan: string; subscriptionEndDate: string }[];
  nearLimitTenants: { id: string; name: string; studentUsage: number; teacherUsage: number }[];
  criticalErrors: number;
}
interface ActivityRow {
  tenantId: string;
  tenantName: string;
  subscriptionPlan: string;
  status: string;
  userCount: number;
  studentCount: number;
  recentActivity: number;
}
interface LogRow { id: string; level: string; message: string; endpoint?: string; createdAt: string }

const PLAN_COLOR: Record<string, string> = {
  FREE: "#94A3B8",
  BASIC: "#7BA7D4",
  PREMIUM: "#A78FD4",
  ENTERPRISE: "#E4A95C",
};

function Card({ title, subtitle, children, className = "" }: { title: string; subtitle?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white border border-zinc-100 rounded-xl p-5 ${className}`}>
      <h2 className="body-font text-xs font-semibold text-zinc-600 uppercase tracking-wider">{title}</h2>
      {subtitle && <p className="body-font text-[11px] text-zinc-400 mt-0.5 mb-4">{subtitle}</p>}
      {!subtitle && <div className="mb-4" />}
      {children}
    </div>
  );
}

function GrowthCard({ label, icon: Icon, metric }: { label: string; icon: React.ElementType; metric: GrowthMetric }) {
  const positive = metric.growth >= 0;
  return (
    <div className="bg-white rounded-xl border border-zinc-100 p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="body-font text-xs text-zinc-400 font-medium">{label}</span>
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#7BA7D4]/10 text-[#7BA7D4]">
          <Icon size={12} strokeWidth={2} />
        </span>
      </div>
      <div className="flex items-baseline gap-2">
        <p className="atlas-font text-2xl font-black text-[#1A1020] leading-none">{metric.current}</p>
        <span className={`inline-flex items-center gap-0.5 body-font text-[11px] font-semibold ${positive ? "text-emerald-600" : "text-rose-600"}`}>
          {positive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
          {Math.abs(metric.growth)}%
        </span>
      </div>
      <p className="body-font text-[10px] text-zinc-400 mt-1">vs {metric.previous} last period</p>
    </div>
  );
}

export default function StudioAnalyticsPage() {
  const [growth, setGrowth] = useState<Growth | null>(null);
  const [trend, setTrend] = useState<TrendPoint[]>([]);
  const [revenue, setRevenue] = useState<RevenuePoint[]>([]);
  const [health, setHealth] = useState<Health | null>(null);
  const [distribution, setDistribution] = useState<Distribution | null>(null);
  const [alerts, setAlerts] = useState<Alerts | null>(null);
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get<Growth>("/platform-analytics/growth"),
      api.get<TrendPoint[]>("/platform-analytics/growth-trend"),
      api.get<RevenuePoint[]>("/platform-analytics/revenue"),
      api.get<Health>("/platform-analytics/health"),
      api.get<Distribution>("/platform-analytics/subscriptions"),
      api.get<Alerts>("/platform-analytics/alerts"),
      api.get<ActivityRow[]>("/platform-analytics/tenant-activity", { limit: 6 }),
      api.get<LogRow[]>("/platform-analytics/recent-activity", { limit: 8 }),
    ])
      .then(([g, t, r, h, d, a, act, l]) => {
        setGrowth(g.data);
        setTrend(Array.isArray(t.data) ? t.data : []);
        setRevenue(Array.isArray(r.data) ? r.data : []);
        setHealth(h.data);
        setDistribution(d.data);
        setAlerts(a.data);
        setActivity(Array.isArray(act.data) ? act.data : []);
        setLogs(Array.isArray(l.data) ? l.data : []);
      })
      .catch(() => setLoadError(true))
      .finally(() => setIsLoading(false));
  }, []);

  const maxTrend = Math.max(1, ...trend.map((t) => Math.max(t.institutions, t.users)));
  const maxRevenue = Math.max(1, ...revenue.map((r) => r.revenue));
  const totalDistribution = distribution
    ? distribution.FREE + distribution.BASIC + distribution.PREMIUM + distribution.ENTERPRISE
    : 0;
  const alertCount = alerts
    ? alerts.expiringSubscriptions.length + alerts.nearLimitTenants.length + (alerts.criticalErrors > 0 ? 1 : 0)
    : 0;

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-5">
        <p className="py-14 text-center body-font text-sm text-zinc-400">Loading analytics…</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex items-center gap-3 rounded-xl bg-rose-50 border border-rose-100 px-4 py-3">
          <AlertTriangle size={14} className="text-rose-600 shrink-0" />
          <p className="body-font text-xs text-rose-700 font-medium">Couldn't load analytics. Try refreshing.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">Platform Analytics</h1>
        <p className="body-font mt-0.5 text-sm text-zinc-500">Growth, revenue, and platform health over time.</p>
      </div>

      {/* Growth */}
      {growth && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <GrowthCard label="Tenants (30d)" icon={Building2} metric={growth.tenants} />
          <GrowthCard label="Login Accounts (30d)" icon={Users} metric={growth.users} />
          <GrowthCard label="Students (30d)" icon={GraduationCap} metric={growth.students} />
        </div>
      )}

      {/* Alerts */}
      {alertCount > 0 && (
        <div className="flex items-start gap-3 rounded-xl bg-amber-50 border border-amber-100 px-4 py-3">
          <Bell size={14} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="body-font text-xs text-amber-700 space-y-1">
            {alerts!.expiringSubscriptions.length > 0 && (
              <p>
                <span className="font-semibold">{alerts!.expiringSubscriptions.length}</span> subscription
                {alerts!.expiringSubscriptions.length !== 1 ? "s" : ""} expiring within 30 days
                {" — "}
                {alerts!.expiringSubscriptions.slice(0, 3).map((t) => t.name).join(", ")}
                {alerts!.expiringSubscriptions.length > 3 ? "…" : ""}
              </p>
            )}
            {alerts!.nearLimitTenants.length > 0 && (
              <p>
                <span className="font-semibold">{alerts!.nearLimitTenants.length}</span> tenant
                {alerts!.nearLimitTenants.length !== 1 ? "s" : ""} near their student/teacher plan limit
              </p>
            )}
            {alerts!.criticalErrors > 0 && (
              <p>
                <span className="font-semibold">{alerts!.criticalErrors}</span> critical error
                {alerts!.criticalErrors !== 1 ? "s" : ""} in the last 24 hours
              </p>
            )}
          </div>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-2">
        {/* Growth trend */}
        <Card title="7-Day Growth Trend">
          {trend.length === 0 ? (
            <p className="body-font text-sm text-zinc-400">No data available.</p>
          ) : (
            <div className="flex items-end gap-2 h-32">
              {trend.map((t) => (
                <div key={t.day} className="flex-1 flex flex-col items-center gap-1.5">
                  <div className="w-full flex items-end gap-0.5 h-24">
                    <div
                      className="flex-1 rounded-t bg-[#7BA7D4]"
                      style={{ height: `${Math.max(4, (t.institutions / maxTrend) * 100)}%` }}
                      title={`${t.institutions} tenants`}
                    />
                    <div
                      className="flex-1 rounded-t bg-[#A78FD4]"
                      style={{ height: `${Math.max(4, (t.users / maxTrend) * 100)}%` }}
                      title={`${t.users} users`}
                    />
                  </div>
                  <span className="body-font text-[10px] text-zinc-400">{t.day}</span>
                </div>
              ))}
            </div>
          )}
          <div className="flex items-center gap-4 mt-3 pt-3 border-t border-zinc-50">
            <span className="inline-flex items-center gap-1.5 body-font text-[11px] text-zinc-500">
              <span className="h-2 w-2 rounded-full bg-[#7BA7D4]" /> Tenants
            </span>
            <span className="inline-flex items-center gap-1.5 body-font text-[11px] text-zinc-500">
              <span className="h-2 w-2 rounded-full bg-[#A78FD4]" /> Users
            </span>
          </div>
        </Card>

        {/* Revenue */}
        <Card title="Estimated MRR (Last 6 Months)" subtitle="List-price × active subscriptions — not collected revenue.">
          {revenue.length === 0 ? (
            <p className="body-font text-sm text-zinc-400">No data available.</p>
          ) : (
            <>
              <div className="flex items-end gap-2 h-32">
                {revenue.map((r) => (
                  <div key={r.month} className="flex-1 flex flex-col items-center gap-1.5">
                    <div
                      className="w-full rounded-t bg-[#6EBF8B]"
                      style={{ height: `${Math.max(4, (r.revenue / maxRevenue) * 100)}%` }}
                      title={formatCurrency(r.revenue, "USD")}
                    />
                    <span className="body-font text-[10px] text-zinc-400">{r.month}</span>
                  </div>
                ))}
              </div>
              <p className="body-font text-[11px] text-zinc-400 mt-3 pt-3 border-t border-zinc-50">
                Current: <span className="font-semibold text-[#1A1020]">{formatCurrency(revenue[revenue.length - 1]?.revenue ?? 0, "USD")}</span>
                {" · "}
                {revenue[revenue.length - 1]?.subscriptions ?? 0} subscriptions
                {" · "}
                {revenue[revenue.length - 1]?.trials ?? 0} trials
              </p>
            </>
          )}
        </Card>

        {/* System health */}
        {health && (
          <Card title="System Health (24h)">
            <div className="grid grid-cols-2 gap-3">
              <Stat icon={Gauge} label="Uptime" value={`${health.uptime}%`} accent={health.uptime >= 99 ? "#6EBF8B" : "#E07B7B"} />
              <Stat icon={AlertTriangle} label="Error Rate" value={`${health.errorRate}%`} accent={health.errorRate < 1 ? "#6EBF8B" : "#E07B7B"} />
              <Stat icon={Zap} label="Requests/hr" value={String(health.requestsPerHour)} accent="#7BA7D4" />
              <Stat icon={Timer} label="Avg Response" value={`${health.avgResponseTime}ms`} accent="#A78FD4" />
            </div>
          </Card>
        )}

        {/* Subscription distribution */}
        {distribution && (
          <Card title="Plan Distribution">
            <div className="space-y-2.5">
              {(Object.entries(distribution) as [keyof Distribution, number][]).map(([plan, count]) => {
                const pct = totalDistribution > 0 ? Math.round((count / totalDistribution) * 100) : 0;
                return (
                  <div key={plan}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="body-font text-xs text-zinc-600">{plan.charAt(0) + plan.slice(1).toLowerCase()}</span>
                      <span className="body-font text-xs font-semibold text-[#1A1020]">{count}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-100 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: PLAN_COLOR[plan] }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        {/* Tenant activity */}
        <Card title="Most Active Tenants (7d)">
          {activity.length === 0 ? (
            <p className="body-font text-sm text-zinc-400">No activity data.</p>
          ) : (
            <ul className="divide-y divide-zinc-50">
              {activity.map((a) => (
                <li key={a.tenantId} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="body-font text-xs font-semibold text-[#1A1020] truncate">{a.tenantName}</p>
                    <p className="body-font text-[10px] text-zinc-400 mt-0.5">
                      {a.subscriptionPlan} · {a.userCount} users · {a.studentCount} students
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 body-font text-[11px] font-semibold text-[#1A1020] shrink-0">
                    <Activity size={10} className="text-zinc-300" /> {a.recentActivity}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Recent activity */}
        <Card title="Recent Activity">
          {logs.length === 0 ? (
            <p className="body-font text-sm text-zinc-400">No recent activity.</p>
          ) : (
            <ul className="divide-y divide-zinc-50">
              {logs.map((l) => (
                <li key={l.id} className="py-2.5">
                  <p className="body-font text-xs text-[#1A1020] truncate">{l.message}</p>
                  <p className="body-font text-[10px] text-zinc-400 mt-0.5">
                    {l.endpoint ? `${l.endpoint} · ` : ""}
                    {new Date(l.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, accent }: { icon: React.ElementType; label: string; value: string; accent: string }) {
  return (
    <div className="rounded-lg bg-zinc-50 px-3 py-2.5">
      <div className="flex items-center gap-1.5 mb-1">
        <Icon size={11} style={{ color: accent }} />
        <span className="body-font text-[10px] text-zinc-400 uppercase tracking-wider">{label}</span>
      </div>
      <p className="atlas-font text-base font-black text-[#1A1020]">{value}</p>
    </div>
  );
}
