"use client";

import { useEffect, useState } from "react";
import { Building2, Plus, Search, ExternalLink } from "lucide-react";
import { api } from "@/lib/api";
import SketchCard from "@/components/admin/common/SketchCard";

interface Tenant {
  id: string;
  name: string;
  slug: string;
  email?: string;
  phone?: string;
  logo?: string;
  brandColor?: string;
  timezone?: string;
  createdAt: string;
}

export default function StudioTenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [formName, setFormName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const load = () => {
    setIsLoading(true);
    api.get<any>("/studio/tenants")
      .then((res) => setTenants(Array.isArray(res.data) ? res.data : []))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  };

  useEffect(() => { load(); }, []);

  const filtered = tenants.filter((t) =>
    !query || t.name.toLowerCase().includes(query.toLowerCase()) || t.slug.toLowerCase().includes(query.toLowerCase())
  );

  async function handleCreate() {
    if (!formName.trim() || !formSlug.trim()) {
      setSaveError("Name and slug are required.");
      return;
    }
    setIsSaving(true);
    setSaveError("");
    try {
      await api.post("/studio/tenants", {
        name: formName.trim(),
        slug: formSlug.trim().toLowerCase().replace(/\s+/g, "-"),
        adminEmail: formEmail.trim() || undefined,
      });
      setShowCreate(false);
      setFormName(""); setFormSlug(""); setFormEmail("");
      load();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to create tenant.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">Tenants</h1>
          <p className="body-font mt-0.5 text-sm text-zinc-500">Schools subscribed to Atlas.</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white hover:opacity-90"
        >
          <Plus size={13} /> New Tenant
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <SketchCard title="Create Tenant" className="bg-white rounded-xl">
          {saveError && <p className="mb-3 body-font text-xs text-rose-600">{saveError}</p>}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="body-font text-xs text-zinc-500">School Name</label>
              <input value={formName} onChange={(e) => { setFormName(e.target.value); setFormSlug(e.target.value.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "")); }} placeholder="e.g. Saint Ignatius High School" className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
            </div>
            <div>
              <label className="body-font text-xs text-zinc-500">Slug</label>
              <input value={formSlug} onChange={(e) => setFormSlug(e.target.value.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, ""))} placeholder="e.g. saint-ignatius" className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
            </div>
            <div>
              <label className="body-font text-xs text-zinc-500">Admin Email (optional)</label>
              <input value={formEmail} onChange={(e) => setFormEmail(e.target.value)} placeholder="admin@school.com" className="mt-1 w-full rounded-lg border border-zinc-200 px-2.5 py-2 body-font text-sm outline-none focus:border-[#406AAF]" />
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button disabled={isSaving} onClick={handleCreate} className="rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white disabled:opacity-60">
              {isSaving ? "Creating…" : "Create Tenant"}
            </button>
            <button onClick={() => setShowCreate(false)} className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs text-zinc-600 hover:bg-zinc-50">Cancel</button>
          </div>
        </SketchCard>
      )}

      {/* Search */}
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tenants…"
          className="w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-4 py-2 body-font text-sm outline-none focus:border-[#406AAF]"
        />
      </div>

      {/* Table */}
      <SketchCard className="bg-white rounded-2xl overflow-hidden">
        {isLoading ? (
          <p className="py-8 text-center body-font text-sm text-zinc-400">Loading tenants…</p>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center">
            <Building2 size={32} className="mx-auto text-zinc-300 mb-3" />
            <p className="body-font text-sm text-zinc-400">No tenants yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full body-font text-sm text-left">
              <thead>
                <tr className="text-zinc-400 border-b border-zinc-100">
                  <th className="px-4 py-3 font-medium">School</th>
                  <th className="px-4 py-3 font-medium">Slug</th>
                  <th className="px-4 py-3 font-medium">Timezone</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id} className="border-t border-zinc-100 hover:bg-zinc-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {t.logo ? (
                          <img src={t.logo} alt="" className="h-6 w-6 rounded object-cover" />
                        ) : (
                          <div className="h-6 w-6 rounded bg-zinc-100 flex items-center justify-center">
                            <Building2 size={12} className="text-zinc-400" />
                          </div>
                        )}
                        <span className="font-medium text-[#1A1020]">{t.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-zinc-500 font-mono text-xs">{t.slug}</td>
                    <td className="px-4 py-3 text-zinc-500">{t.timezone || "—"}</td>
                    <td className="px-4 py-3 text-zinc-400 text-xs">{new Date(t.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <a href={`/studio/tenants/${t.id}`} className="inline-flex items-center gap-1 body-font text-xs font-medium text-[#406AAF] hover:underline">
                        Manage <ExternalLink size={11} />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SketchCard>
    </div>
  );
}
