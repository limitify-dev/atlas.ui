"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Building2, Plus, UserPlus } from "lucide-react";
import { api } from "@/lib/api";
import SketchCard from "@/components/admin/common/SketchCard";

export default function TenantDetailPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const [tenant, setTenant] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [subscription, setSubscription] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Create admin user form
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formUsername, setFormUsername] = useState("");
  const [formPassword, setFormPassword] = useState("");
  const [formRole, setFormRole] = useState("ADMIN");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");

  const loadData = () => {
    Promise.allSettled([
      api.get(`/tenants/${tenantId}`),
      api.get(`/tenants/${tenantId}/stats`),
      api.get(`/subscriptions/${tenantId}`),
      api.get(`/users`, { tenantId }),
    ]).then(([tenantRes, statsRes, subRes, usersRes]) => {
      if (tenantRes.status === "fulfilled") setTenant(tenantRes.value.data);
      if (statsRes.status === "fulfilled") setStats(statsRes.value.data);
      if (subRes.status === "fulfilled") setSubscription(subRes.value.data);
      if (usersRes.status === "fulfilled") {
        const data = usersRes.value.data;
        setUsers(Array.isArray(data) ? data : []);
      }
    }).finally(() => setIsLoading(false));
  };

  useEffect(() => { loadData(); }, [tenantId]);

  async function handleCreateUser() {
    if (!formName.trim() || !formEmail.trim() || !formUsername.trim() || !formPassword.trim()) {
      setSaveError("All fields are required.");
      return;
    }
    setIsSaving(true);
    setSaveError("");
    setSaveSuccess("");
    try {
      await api.post("/users", {
        name: formName.trim(),
        email: formEmail.trim(),
        username: formUsername.trim(),
        password: formPassword,
        role: formRole,
        tenantId,
        status: "ACTIVE",
      });
      setSaveSuccess(`User ${formName} created successfully.`);
      setFormName(""); setFormEmail(""); setFormUsername(""); setFormPassword("");
      setShowCreateUser(false);
      // Reload users list
      api.get(`/users`, { tenantId }).then((res) => {
        const data = res.data;
        setUsers(Array.isArray(data) ? data : []);
      }).catch(() => {});
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to create user.");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) return <p className="py-8 text-center body-font text-sm text-zinc-400">Loading tenant…</p>;
  if (!tenant) return <p className="py-8 text-center body-font text-sm text-zinc-400">Tenant not found.</p>;

  return (
    <div className="space-y-5">
      <Link href="/studio/tenants" className="inline-flex items-center gap-1 body-font text-sm text-zinc-600 hover:text-zinc-900">
        <ArrowLeft size={14} /> Back to Tenants
      </Link>

      <div className="flex items-center justify-between gap-3">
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
        <button
          onClick={() => { setShowCreateUser(true); setSaveError(""); setSaveSuccess(""); }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white hover:opacity-90"
        >
          <UserPlus size={13} /> Create Admin User
        </button>
      </div>

      {/* Create user form */}
      {showCreateUser && (
        <SketchCard title="Create Admin User" className="bg-white rounded-xl">
          {saveError && <p className="mb-3 body-font text-xs text-rose-600">{saveError}</p>}
          {saveSuccess && <p className="mb-3 body-font text-xs text-emerald-600">{saveSuccess}</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="body-font text-xs text-zinc-500">Full Name</label>
              <input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="e.g. John Doe" className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
            </div>
            <div>
              <label className="body-font text-xs text-zinc-500">Email</label>
              <input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} placeholder="admin@school.com" className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
            </div>
            <div>
              <label className="body-font text-xs text-zinc-500">Username</label>
              <input value={formUsername} onChange={(e) => setFormUsername(e.target.value)} placeholder="e.g. jdoe_admin" className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
            </div>
            <div>
              <label className="body-font text-xs text-zinc-500">Password</label>
              <input type="password" value={formPassword} onChange={(e) => setFormPassword(e.target.value)} placeholder="Minimum 8 characters" className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
            </div>
            <div>
              <label className="body-font text-xs text-zinc-500">Role</label>
              <select value={formRole} onChange={(e) => setFormRole(e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]">
                <option value="ADMIN">Admin</option>
                <option value="DOS">Director of Studies (DOS)</option>
                <option value="DM">Discipline Master (DM)</option>
              </select>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button disabled={isSaving} onClick={handleCreateUser} className="rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60">
              {isSaving ? "Creating…" : "Create User"}
            </button>
            <button onClick={() => setShowCreateUser(false)} className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs text-zinc-600 hover:bg-zinc-50">Cancel</button>
          </div>
        </SketchCard>
      )}

      <div className="grid gap-5 xl:grid-cols-2">
        <SketchCard title="Details" className="bg-white rounded-2xl">
          <div className="space-y-2 body-font text-sm">
            {[
              ["Timezone", tenant.timezone || "—"],
              ["Status", tenant.status],
              ["Plan", tenant.subscriptionPlan],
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
              {Object.entries(stats).filter(([k]) => k !== 'id' && k !== 'name').map(([key, val]) => (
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

        {/* Users list */}
        <SketchCard title="Users" className="bg-white rounded-2xl xl:col-span-2">
          {users.length === 0 ? (
            <div className="py-6 text-center">
              <p className="body-font text-sm text-zinc-400">No users yet.</p>
              <button onClick={() => setShowCreateUser(true)} className="mt-2 inline-flex items-center gap-1 body-font text-xs font-medium text-[#406AAF] hover:underline">
                <Plus size={11} /> Create the first admin user
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full body-font text-sm text-left">
                <thead>
                  <tr className="text-zinc-400 border-b border-zinc-100">
                    <th className="px-3 py-2.5 font-medium">Name</th>
                    <th className="px-3 py-2.5 font-medium">Username</th>
                    <th className="px-3 py-2.5 font-medium">Email</th>
                    <th className="px-3 py-2.5 font-medium">Role</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u: any) => (
                    <tr key={u.id} className="border-t border-zinc-100 hover:bg-zinc-50">
                      <td className="px-3 py-2.5 font-medium text-[#1A1020]">{u.name}</td>
                      <td className="px-3 py-2.5 text-zinc-500 font-mono text-xs">{u.username}</td>
                      <td className="px-3 py-2.5 text-zinc-500">{u.email || "—"}</td>
                      <td className="px-3 py-2.5">
                        <span className="rounded-full bg-[#EEF4FB] px-2 py-0.5 body-font text-[11px] font-semibold text-[#406AAF]">{u.role}</span>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={`rounded-full px-2 py-0.5 body-font text-[11px] font-semibold ${u.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-zinc-100 text-zinc-500'}`}>
                          {u.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SketchCard>

        {subscription && (
          <SketchCard title="Subscription" className="bg-white rounded-2xl xl:col-span-2">
            <div className="grid gap-2 sm:grid-cols-4 body-font text-sm">
              {[
                ["Plan", subscription.plan || tenant.subscriptionPlan],
                ["Status", subscription.status || tenant.status],
                ["Expires", tenant.subscriptionEndDate ? new Date(tenant.subscriptionEndDate).toLocaleDateString() : "—"],
                ["Max Students", tenant.maxStudents || "Unlimited"],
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
