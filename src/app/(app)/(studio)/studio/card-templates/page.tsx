"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TableSkeleton } from "@/components/ui/Skeletons";
import { CreditCard, Plus, Star, Trash2, X } from "lucide-react";
import { api } from "@/lib/api";

interface CardTemplate {
  id: string;
  name: string;
  tenantId: string | null;
  cardType: string;
  widthMm: number;
  heightMm: number;
  isDefault: boolean;
  updatedAt: string;
}

interface TenantOption {
  id: string;
  name: string;
}

const CARD_TYPES = ["STUDENT", "TEACHER", "STAFF", "VISITOR"];

// Widths/heights are landscape (width > height); the Orientation toggle swaps them.
const CARD_SIZE_PRESETS = [
  { id: "CR80", label: "CR80 · Standard (Credit Card / RFID)", widthMm: 85.6, heightMm: 54 },
  { id: "CR79", label: "CR79 · Retransfer Print", widthMm: 83.9, heightMm: 51.9 },
  { id: "CR100", label: "CR100 · Large Format", widthMm: 98.6, heightMm: 67.9 },
  { id: "ID2", label: "ISO ID-2 (Old National ID)", widthMm: 105, heightMm: 74 },
  { id: "CUSTOM", label: "Custom size…", widthMm: 85.6, heightMm: 54 },
] as const;

const DEFAULT_FORM = {
  name: "",
  cardType: "STUDENT",
  tenantId: "",
  sizePreset: "CR80" as (typeof CARD_SIZE_PRESETS)[number]["id"],
  orientation: "landscape" as "landscape" | "portrait",
  customWidthMm: "85.6",
  customHeightMm: "54",
};

const inputCls =
  "w-full body-font text-sm text-[#1A1020] bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#7BA7D4]/40 focus:border-[#7BA7D4]";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="body-font text-[11px] font-semibold text-zinc-500 mb-1 block">{label}</span>
      {children}
    </label>
  );
}

export default function CardTemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<CardTemplate[]>([]);
  const [tenants, setTenants] = useState<TenantOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [settingDefaultId, setSettingDefaultId] = useState<string | null>(null);

  const load = () => {
    setIsLoading(true);
    api
      .get<CardTemplate[]>("/studio/card-templates")
      .then((r) => setTemplates(Array.isArray(r.data) ? r.data : []))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
    api
      .get<TenantOption[]>("/studio/tenants")
      .then((r) => setTenants(Array.isArray(r.data) ? r.data : []))
      .catch(() => {});
  }, []);

  const tenantName = (id: string | null) =>
    id ? tenants.find((t) => t.id === id)?.name ?? "Unknown tenant" : "Platform default";

  function computeDims(f: typeof form) {
    const preset = CARD_SIZE_PRESETS.find((p) => p.id === f.sizePreset)!;
    let widthMm = f.sizePreset === "CUSTOM" ? parseFloat(f.customWidthMm) || 85.6 : preset.widthMm;
    let heightMm = f.sizePreset === "CUSTOM" ? parseFloat(f.customHeightMm) || 54 : preset.heightMm;
    if (f.orientation === "portrait") [widthMm, heightMm] = [heightMm, widthMm];
    return { widthMm, heightMm };
  }

  async function handleCreate() {
    if (!form.name.trim()) {
      setCreateError("Template name is required.");
      return;
    }
    setCreating(true);
    setCreateError("");
    try {
      const { widthMm, heightMm } = computeDims(form);
      const res = await api.post<CardTemplate>("/studio/card-templates", {
        name: form.name.trim(),
        cardType: form.cardType,
        tenantId: form.tenantId || undefined,
        widthMm,
        heightMm,
      });
      const id = (res.data as any)?.id;
      setShowCreate(false);
      setForm(DEFAULT_FORM);
      if (id) router.push(`/studio/card-templates/${id}/editor`);
      else load();
    } catch {
      setCreateError("Failed to create template.");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this card template? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      await api.delete(`/studio/card-templates/${id}`);
      load();
    } catch {
      /* silent */
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSetDefault(id: string) {
    setSettingDefaultId(id);
    try {
      await api.patch(`/studio/card-templates/${id}`, { isDefault: true });
      load();
    } catch {
      /* silent */
    } finally {
      setSettingDefaultId(null);
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="atlas-font text-xl font-black text-[#1A1020] tracking-tight">Card Templates</h1>
          <p className="body-font text-sm text-zinc-400 mt-0.5">
            Design the printable ID cards Atlas generates for students, teachers, and staff.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#427AB5] px-3 py-2 body-font text-xs font-semibold text-white hover:opacity-90 transition-opacity"
        >
          <Plus size={12} /> New Template
        </button>
      </div>

      {showCreate && (
        <div className="bg-white border border-zinc-100 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="body-font text-xs font-semibold text-zinc-500 uppercase tracking-wider">New Template</p>
            <button onClick={() => setShowCreate(false)} className="text-zinc-400 hover:text-zinc-600">
              <X size={14} />
            </button>
          </div>
          {createError && <p className="body-font text-xs text-rose-600 mb-3">{createError}</p>}
          <div className="grid grid-cols-3 gap-3">
            <Field label="Template Name">
              <input
                className={inputCls}
                placeholder="e.g. Template Name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </Field>
            <Field label="Card Type">
              <select
                className={inputCls}
                value={form.cardType}
                onChange={(e) => setForm((f) => ({ ...f, cardType: e.target.value }))}
              >
                {CARD_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t.charAt(0) + t.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tenant">
              <select
                className={inputCls}
                value={form.tenantId}
                onChange={(e) => setForm((f) => ({ ...f, tenantId: e.target.value }))}
              >
                <option value="">Platform default</option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-3 mt-3">
            <Field label="Card Size">
              <select
                className={inputCls}
                value={form.sizePreset}
                onChange={(e) => setForm((f) => ({ ...f, sizePreset: e.target.value as typeof f.sizePreset }))}
              >
                {CARD_SIZE_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Orientation">
              <div className="flex items-center gap-1 bg-zinc-50 border border-zinc-200 rounded-lg p-1">
                {(["landscape", "portrait"] as const).map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, orientation: o }))}
                    className={`flex-1 body-font text-xs font-semibold rounded-md py-1.5 capitalize transition-colors ${
                      form.orientation === o ? "bg-white text-[#1A1020] shadow-sm" : "text-zinc-400 hover:text-zinc-600"
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </Field>
            {form.sizePreset === "CUSTOM" ? (
              <div className="grid grid-cols-2 gap-2">
                <Field label="Width (mm)">
                  <input
                    type="number"
                    className={inputCls}
                    value={form.customWidthMm}
                    onChange={(e) => setForm((f) => ({ ...f, customWidthMm: e.target.value }))}
                  />
                </Field>
                <Field label="Height (mm)">
                  <input
                    type="number"
                    className={inputCls}
                    value={form.customHeightMm}
                    onChange={(e) => setForm((f) => ({ ...f, customHeightMm: e.target.value }))}
                  />
                </Field>
              </div>
            ) : (
              <div className="flex items-end pb-2">
                <p className="body-font text-xs text-zinc-400">
                  {(() => {
                    const { widthMm, heightMm } = computeDims(form);
                    return `${widthMm} × ${heightMm} mm`;
                  })()}
                </p>
              </div>
            )}
          </div>
          <div className="flex justify-end mt-4">
            <button
              onClick={handleCreate}
              disabled={creating}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#427AB5] px-4 py-2 body-font text-xs font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {creating ? "Creating…" : "Create & Open Editor"}
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : templates.length === 0 ? (
        <div className="bg-white border border-zinc-100 rounded-xl p-10 text-center">
          <CreditCard size={22} className="mx-auto text-zinc-300 mb-2" />
          <p className="body-font text-sm text-zinc-400">No card templates yet.</p>
        </div>
      ) : (
        <div className="bg-white border border-zinc-100 rounded-xl divide-y divide-zinc-100">
          {templates.map((t) => (
            <Link
              key={t.id}
              href={`/studio/card-templates/${t.id}/editor`}
              className="flex items-center gap-4 px-5 py-3.5 hover:bg-zinc-50/70 transition-colors"
            >
              <div className="h-10 w-16 rounded-md border border-zinc-200 bg-zinc-50 flex items-center justify-center shrink-0">
                <CreditCard size={14} className="text-zinc-300" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="body-font text-sm font-semibold text-[#1A1020] truncate">{t.name}</p>
                  {t.isDefault && <Star size={11} className="text-amber-400 fill-amber-400" />}
                </div>
                <p className="body-font text-[11px] text-zinc-400 mt-0.5">
                  {tenantName(t.tenantId)} · {t.cardType.charAt(0) + t.cardType.slice(1).toLowerCase()} ·{" "}
                  {t.widthMm}×{t.heightMm}mm
                </p>
              </div>
              {!t.isDefault && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    handleSetDefault(t.id);
                  }}
                  disabled={settingDefaultId === t.id}
                  title="Set as default for this card type"
                  className="text-zinc-300 hover:text-amber-500 transition-colors p-1.5 disabled:opacity-50"
                >
                  <Star size={14} />
                </button>
              )}
              <button
                onClick={(e) => {
                  e.preventDefault();
                  handleDelete(t.id);
                }}
                disabled={deletingId === t.id}
                className="text-zinc-300 hover:text-rose-500 transition-colors p-1.5 disabled:opacity-50"
              >
                <Trash2 size={14} />
              </button>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
