"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Circle as CircleIcon,
  Eye,
  EyeOff,
  Image as ImageIcon,
  MousePointer2,
  QrCode,
  Square,
  Trash2,
  Type,
  User,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { api } from "@/lib/api";

// 300dpi so the design canvas is print-resolution from the start.
const PX_PER_MM = 11.811;

const GUIDE_COLOR = "#FF3B8D";
const SNAP_SCREEN_PX = 8; // snap tolerance, in on-screen pixels (independent of zoom)
const MARGIN_MM = 4; // proportional "safe margin" guide, scales with the card via PX_PER_MM

const BLANK_SIDE = { version: "6.0.0", objects: [] };

type Side = "front" | "back";

interface CardTemplate {
  id: string;
  name: string;
  cardType: string;
  widthMm: number;
  heightMm: number;
  design: { front?: unknown; back?: unknown; objects?: unknown } | null;
}

interface DynamicField {
  token: string;
  label: string;
  kind: "text" | "image" | "qr";
}

const DYNAMIC_FIELDS: DynamicField[] = [
  { token: "student.name", label: "Student Name", kind: "text" },
  { token: "student.class", label: "Student Class", kind: "text" },
  { token: "student.studentId", label: "Student ID", kind: "text" },
  { token: "student.gender", label: "Student Gender", kind: "text" },
  { token: "student.program", label: "Student Program (Day/Boarding)", kind: "text" },
  { token: "student.photo", label: "Student Photo", kind: "image" },
  { token: "tenant.name", label: "School Name", kind: "text" },
  { token: "tenant.logo", label: "School Logo", kind: "image" },
  { token: "tenant.academicYear", label: "Academic Year", kind: "text" },
  { token: "card.number", label: "Card Number", kind: "text" },
  { token: "card.expiry", label: "Expiry Date", kind: "text" },
  { token: "card.qr", label: "QR Code", kind: "qr" },
];

type Tool = "select" | "text" | "rect" | "circle" | "image" | "photo" | "qr";

const TOOLS: { id: Tool; icon: typeof MousePointer2; label: string }[] = [
  { id: "select", icon: MousePointer2, label: "Select (V)" },
  { id: "text", icon: Type, label: "Text (T)" },
  { id: "rect", icon: Square, label: "Rectangle (R)" },
  { id: "circle", icon: CircleIcon, label: "Circle (O)" },
  { id: "image", icon: ImageIcon, label: "Upload image" },
  { id: "photo", icon: User, label: "Student photo placeholder" },
  { id: "qr", icon: QrCode, label: "QR code placeholder" },
];

const panelCls = "bg-white border border-zinc-200 rounded-xl";
const inputCls =
  "w-full body-font text-xs text-[#1A1020] bg-zinc-50 border border-zinc-200 rounded-md px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#7BA7D4]/40 focus:border-[#7BA7D4]";

export default function CardTemplateEditorPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const canvasElRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<any>(null);
  const fabricModuleRef = useRef<any>(null);

  const [template, setTemplate] = useState<CardTemplate | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [tool, setTool] = useState<Tool>("select");
  const [selected, setSelected] = useState<any>(null);
  const [layers, setLayers] = useState<any[]>([]);
  const [side, setSide] = useState<Side>("front");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [hasBgImage, setHasBgImage] = useState(false);
  const [, forceTick] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bgFileInputRef = useRef<HTMLInputElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const sidesRef = useRef<{ front: any; back: any }>({ front: BLANK_SIDE, back: BLANK_SIDE });
  const isLoadingSideRef = useRef(false);

  const refreshLayers = useCallback(() => {
    const c = fabricRef.current;
    if (!c) return;
    setLayers([...c.getObjects()].reverse());
  }, []);

  const [editTick, setEditTick] = useState(0);
  const markDirty = useCallback(() => {
    setDirty(true);
    setEditTick((t) => t + 1);
  }, []);

  // ── Boot the Fabric canvas once the template is loaded ──
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const res = await api.get<CardTemplate>(`/studio/card-templates/${id}`);
      if (cancelled) return;
      const t = res.data as CardTemplate;
      setTemplate(t);
      setName(t.name);

      // Normalize both the new { front, back } shape and legacy single-canvas
      // templates (design.objects directly) — legacy designs become the front.
      const design = t.design;
      if (design && (design.front || design.back)) {
        sidesRef.current = {
          front: design.front ?? BLANK_SIDE,
          back: design.back ?? BLANK_SIDE,
        };
      } else if (design && Array.isArray((design as any).objects)) {
        sidesRef.current = { front: design, back: BLANK_SIDE };
      } else {
        sidesRef.current = { front: BLANK_SIDE, back: BLANK_SIDE };
      }

      const fabricModule = await import("fabric");
      if (cancelled || !canvasElRef.current) return;
      fabricModuleRef.current = fabricModule;

      const widthPx = Math.round(t.widthMm * PX_PER_MM);
      const heightPx = Math.round(t.heightMm * PX_PER_MM);

      const canvas = new fabricModule.Canvas(canvasElRef.current, {
        width: widthPx,
        height: heightPx,
        backgroundColor: "#ffffff",
        preserveObjectStacking: true,
      });
      fabricRef.current = canvas;

      isLoadingSideRef.current = true;
      await canvas.loadFromJSON(sidesRef.current.front);
      canvas.renderAll();
      isLoadingSideRef.current = false;
      setBgColor((canvas.backgroundColor as string) || "#ffffff");
      setHasBgImage(!!canvas.backgroundImage);

      const onSelection = () => setSelected(canvas.getActiveObject() ?? null);
      const onCleared = () => setSelected(null);
      const onChanged = () => {
        if (isLoadingSideRef.current) return;
        markDirty();
        refreshLayers();
        forceTick((v) => v + 1);
      };

      canvas.on("selection:created", onSelection);
      canvas.on("selection:updated", onSelection);
      canvas.on("selection:cleared", onCleared);
      canvas.on("object:modified", onChanged);
      canvas.on("object:added", onChanged);
      canvas.on("object:removed", onChanged);
      canvas.on("object:moving", handleObjectMoving);
      canvas.on("mouse:up", clearGuides);

      refreshLayers();
      setLoading(false);
    })();

    return () => {
      cancelled = true;
      fabricRef.current?.dispose();
      fabricRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // ── Zoom (keeps canvas element crisp; objects stay in design units) ──
  useEffect(() => {
    const c = fabricRef.current;
    const t = template;
    if (!c || !t) return;
    c.setZoom(zoom);
    c.setDimensions({
      width: Math.round(t.widthMm * PX_PER_MM * zoom),
      height: Math.round(t.heightMm * PX_PER_MM * zoom),
    });
    c.renderAll();
  }, [zoom, template]);

  // ── Trackpad pinch-zoom (and ctrl+wheel) over the canvas ──
  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container) return;
    function onWheel(e: WheelEvent) {
      // Trackpad pinch gestures arrive as wheel events with ctrlKey set by the
      // browser; plain two-finger scroll (no ctrlKey) should pan, not zoom.
      if (!e.ctrlKey) return;
      e.preventDefault();
      setZoom((z) => {
        const next = z * (1 - e.deltaY * 0.01);
        return Math.min(3, Math.max(0.25, +next.toFixed(2)));
      });
    }
    container.addEventListener("wheel", onWheel, { passive: false });
    return () => container.removeEventListener("wheel", onWheel);
  }, []);

  // ── Keyboard shortcuts ──
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if ((e.key === "Delete" || e.key === "Backspace") && selected) {
        e.preventDefault();
        deleteSelected();
      } else if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        handleSave();
      } else if (e.key === "v") setTool("select");
      else if (e.key === "t") setTool("text");
      else if (e.key === "r") setTool("rect");
      else if (e.key === "o") setTool("circle");
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, name, side]);

  // ── Auto-save: debounced 1.5s after the last edit ──
  useEffect(() => {
    if (!dirty || editTick === 0) return;
    const t = setTimeout(() => {
      handleSave();
    }, 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editTick]);

  function addObject(obj: any) {
    const c = fabricRef.current;
    if (!c) return;
    c.add(obj);
    c.setActiveObject(obj);
    c.renderAll();
    setTool("select");
  }

  function handleToolClick(t: Tool) {
    const fabricModule = fabricModuleRef.current;
    const c = fabricRef.current;
    if (!c || !fabricModule) return;

    if (t === "image") {
      fileInputRef.current?.click();
      return;
    }
    if (t === "text") {
      const text = new fabricModule.Textbox("Double-click to edit", {
        left: 20,
        top: 20,
        width: 200,
        fontSize: 20,
        fill: "#1A1020",
        fontFamily: "Arial",
      });
      addObject(text);
      return;
    }
    if (t === "rect") {
      const rect = new fabricModule.Rect({
        left: 20,
        top: 20,
        width: 120,
        height: 80,
        fill: "#7BA7D4",
      });
      addObject(rect);
      return;
    }
    if (t === "circle") {
      const circle = new fabricModule.Circle({
        left: 20,
        top: 20,
        radius: 40,
        fill: "#427AB5",
      });
      addObject(circle);
      return;
    }
    if (t === "photo") {
      const rect = new fabricModule.Rect({
        left: 20,
        top: 20,
        width: 110,
        height: 130,
        fill: "#e4e4e7",
        stroke: "#a1a1aa",
        strokeDashArray: [6, 4],
        data: { placeholder: "student.photo" },
      });
      const label = new fabricModule.Textbox("Student Photo", {
        left: 20,
        top: 20 + 130 / 2 - 8,
        width: 110,
        fontSize: 11,
        fill: "#71717a",
        textAlign: "center",
        selectable: false,
        evented: false,
      });
      const group = new fabricModule.Group([rect, label], {
        left: 20,
        top: 20,
        data: { placeholder: "student.photo" },
      });
      addObject(group);
      return;
    }
    if (t === "qr") {
      const rect = new fabricModule.Rect({
        left: 20,
        top: 20,
        width: 90,
        height: 90,
        fill: "#f4f4f5",
        stroke: "#a1a1aa",
        strokeDashArray: [6, 4],
      });
      const label = new fabricModule.Textbox("QR", {
        left: 20,
        top: 20 + 90 / 2 - 8,
        width: 90,
        fontSize: 12,
        fill: "#71717a",
        textAlign: "center",
        selectable: false,
        evented: false,
      });
      const group = new fabricModule.Group([rect, label], {
        left: 20,
        top: 20,
        data: { placeholder: "card.qr" },
      });
      addObject(group);
      return;
    }
    setTool(t);
  }

  function handleImagePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const fabricModule = fabricModuleRef.current;
      const c = fabricRef.current;
      if (!fabricModule || !c) return;
      const img = await fabricModule.FabricImage.fromURL(reader.result as string);
      img.set({ left: 20, top: 20 });
      const maxDim = 200;
      if (img.width && img.width > maxDim) img.scaleToWidth(maxDim);
      addObject(img);
    };
    reader.readAsDataURL(file);
  }

  function clearGuides() {
    const c = fabricRef.current;
    if (!c) return;
    c.clearContext(c.contextTop);
  }

  function drawGuideLines(lines: { type: "v" | "h"; pos: number }[]) {
    const c = fabricRef.current;
    if (!c) return;
    const ctx: CanvasRenderingContext2D = c.contextTop;
    c.clearContext(ctx);
    if (lines.length === 0) return;
    const zoom = c.getZoom();
    ctx.save();
    ctx.strokeStyle = GUIDE_COLOR;
    ctx.lineWidth = 1;
    for (const line of lines) {
      ctx.beginPath();
      if (line.type === "v") {
        ctx.moveTo(line.pos * zoom, 0);
        ctx.lineTo(line.pos * zoom, c.height);
      } else {
        ctx.moveTo(0, line.pos * zoom);
        ctx.lineTo(c.width, line.pos * zoom);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Figma-style smart guides: snaps the dragged object to the card's edges,
  // center, and a proportional safe-margin inset, drawing a guide line
  // whenever it's within tolerance of one of those targets.
  function handleObjectMoving(e: any) {
    const obj = e.target;
    const c = fabricRef.current;
    if (!obj || !c) return;

    const zoom = c.getZoom();
    const snap = SNAP_SCREEN_PX / zoom;
    const baseW = c.width / zoom;
    const baseH = c.height / zoom;
    const marginPx = MARGIN_MM * PX_PER_MM;

    const box = obj.getBoundingRect(true, true);
    const left = box.left;
    const top = box.top;
    const right = box.left + box.width;
    const bottom = box.top + box.height;
    const centerX = box.left + box.width / 2;
    const centerY = box.top + box.height / 2;

    const xTargets = [
      { at: 0, value: left },
      { at: marginPx, value: left },
      { at: baseW / 2, value: centerX },
      { at: baseW - marginPx, value: right },
      { at: baseW, value: right },
    ];
    const yTargets = [
      { at: 0, value: top },
      { at: marginPx, value: top },
      { at: baseH / 2, value: centerY },
      { at: baseH - marginPx, value: bottom },
      { at: baseH, value: bottom },
    ];

    const lines: { type: "v" | "h"; pos: number }[] = [];
    let bestX: { at: number; delta: number } | null = null;
    for (const t of xTargets) {
      const delta = t.at - t.value;
      if (Math.abs(delta) <= snap && (!bestX || Math.abs(delta) < Math.abs(bestX.delta))) {
        bestX = { at: t.at, delta };
      }
    }
    let bestY: { at: number; delta: number } | null = null;
    for (const t of yTargets) {
      const delta = t.at - t.value;
      if (Math.abs(delta) <= snap && (!bestY || Math.abs(delta) < Math.abs(bestY.delta))) {
        bestY = { at: t.at, delta };
      }
    }

    if (bestX) {
      obj.left = (obj.left ?? 0) + bestX.delta;
      lines.push({ type: "v", pos: bestX.at });
    }
    if (bestY) {
      obj.top = (obj.top ?? 0) + bestY.delta;
      lines.push({ type: "h", pos: bestY.at });
    }
    if (bestX || bestY) obj.setCoords();

    drawGuideLines(lines);
  }

  function deleteSelected() {
    const c = fabricRef.current;
    if (!c || !selected) return;
    c.remove(selected);
    c.discardActiveObject();
    c.renderAll();
    setSelected(null);
  }

  function bindDynamicField(token: string) {
    const c = fabricRef.current;
    if (!c || !selected) return;
    const field = DYNAMIC_FIELDS.find((f) => f.token === token);
    selected.set("data", { ...(selected.data ?? {}), placeholder: token || undefined });
    if (field?.kind === "text" && typeof selected.set === "function" && "text" in selected) {
      selected.set("text", `{{${token}}}`);
    }
    c.renderAll();
    forceTick((v) => v + 1);
    markDirty();
  }

  function updateSelected(patch: Record<string, unknown>) {
    const c = fabricRef.current;
    if (!c || !selected) return;
    selected.set(patch);
    c.renderAll();
    forceTick((v) => v + 1);
    markDirty();
  }

  async function switchSide(next: Side) {
    const c = fabricRef.current;
    if (!c || next === side) return;
    clearGuides();
    // Fabric's toJSON() takes no args and ignores any properties list — use
    // toObject() to actually forward ["data"] so placeholder bindings survive.
    sidesRef.current[side] = c.toObject(["data"]);
    c.discardActiveObject();
    setSelected(null);
    isLoadingSideRef.current = true;
    c.clear();
    c.backgroundColor = "#ffffff";
    await c.loadFromJSON(sidesRef.current[next]);
    c.renderAll();
    isLoadingSideRef.current = false;
    setSide(next);
    setBgColor((c.backgroundColor as string) || "#ffffff");
    setHasBgImage(!!c.backgroundImage);
    refreshLayers();
  }

  function updateBackgroundColor(color: string) {
    const c = fabricRef.current;
    if (!c) return;
    c.backgroundColor = color;
    c.renderAll();
    setBgColor(color);
    markDirty();
  }

  function handleBackgroundImagePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const fabricModule = fabricModuleRef.current;
      const c = fabricRef.current;
      if (!fabricModule || !c) return;
      const img = await fabricModule.FabricImage.fromURL(reader.result as string);
      img.set({ originX: "left", originY: "top", left: 0, top: 0 });
      img.scaleX = c.width / img.width;
      img.scaleY = c.height / img.height;
      c.backgroundImage = img;
      c.renderAll();
      setHasBgImage(true);
      markDirty();
    };
    reader.readAsDataURL(file);
  }

  function removeBackgroundImage() {
    const c = fabricRef.current;
    if (!c) return;
    c.backgroundImage = undefined;
    c.renderAll();
    setHasBgImage(false);
    markDirty();
  }

  function reorderSelected(action: "front" | "back" | "forward" | "backward") {
    const c = fabricRef.current;
    if (!c || !selected) return;
    if (action === "front") c.bringObjectToFront(selected);
    else if (action === "back") c.sendObjectToBack(selected);
    else if (action === "forward") c.bringObjectForward(selected);
    else c.sendObjectBackwards(selected);
    c.renderAll();
    refreshLayers();
    markDirty();
  }

  async function handleSave() {
    const c = fabricRef.current;
    if (!c || !template || saving) return;
    setSaving(true);
    try {
      sidesRef.current[side] = c.toObject(["data"]);
      const design = { front: sidesRef.current.front, back: sidesRef.current.back };
      await api.patch(`/studio/card-templates/${template.id}`, { name, design });
      setDirty(false);
    } catch {
      /* silent — keep dirty flag so the user notices the unsaved indicator */
    } finally {
      setSaving(false);
    }
  }

  function selectLayer(obj: any) {
    const c = fabricRef.current;
    if (!c) return;
    c.setActiveObject(obj);
    c.renderAll();
    setSelected(obj);
  }

  function toggleVisible(obj: any) {
    obj.set("visible", !obj.visible);
    fabricRef.current?.renderAll();
    forceTick((v) => v + 1);
    markDirty();
  }

  const selectedPlaceholder = selected?.data?.placeholder ?? "";
  const isText = selected && "text" in selected && typeof selected.text === "string";

  return (
    <div className="h-screen w-screen flex flex-col bg-[#F4F5F7] overflow-hidden">
      {/* Top bar */}
      <header className="h-12 shrink-0 flex items-center justify-between gap-4 px-3 bg-white border-b border-zinc-200">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => router.push("/studio/card-templates")}
            className="text-zinc-400 hover:text-zinc-700 transition-colors p-1"
          >
            <ArrowLeft size={16} />
          </button>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              markDirty();
            }}
            className="body-font text-sm font-semibold text-[#1A1020] bg-transparent border-none outline-none focus:bg-zinc-50 rounded px-1.5 py-1 min-w-0"
          />
          {template && (
            <span className="body-font text-[11px] text-zinc-400 shrink-0 hidden sm:inline">
              {template.cardType.charAt(0) + template.cardType.slice(1).toLowerCase()} ·{" "}
              {template.widthMm}×{template.heightMm}mm
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 bg-zinc-50 border border-zinc-200 rounded-lg p-1 shrink-0">
          {(["front", "back"] as Side[]).map((s) => (
            <button
              key={s}
              onClick={() => switchSide(s)}
              className={`body-font text-xs font-semibold rounded-md px-3 py-1 transition-colors ${
                side === s ? "bg-white text-[#1A1020] shadow-sm" : "text-zinc-400 hover:text-zinc-600"
              }`}
            >
              {s === "front" ? "Front" : "Back"}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 bg-zinc-50 border border-zinc-200 rounded-lg px-1 py-1">
            <button
              onClick={() => setZoom((z) => Math.max(0.25, +(z - 0.25).toFixed(2)))}
              className="text-zinc-500 hover:text-zinc-800 p-1"
            >
              <ZoomOut size={13} />
            </button>
            <span className="body-font text-[11px] text-zinc-500 w-9 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
              className="text-zinc-500 hover:text-zinc-800 p-1"
            >
              <ZoomIn size={13} />
            </button>
          </div>
          <button
            onClick={handleSave}
            disabled={saving || !dirty}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#427AB5] px-3.5 py-1.5 body-font text-xs font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-40"
          >
            {saving ? "Saving…" : dirty ? "Save" : "Saved"}
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0 relative">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#F4F5F7]">
            <p className="body-font text-sm text-zinc-400">Loading template…</p>
          </div>
        )}
        {/* Left: tools + layers */}
          <aside className="w-56 shrink-0 border-r border-zinc-200 bg-white flex flex-col">
            <div className="p-2 grid grid-cols-4 gap-1 border-b border-zinc-100">
              {TOOLS.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    title={t.label}
                    onClick={() => handleToolClick(t.id)}
                    className={`flex items-center justify-center rounded-lg p-2 transition-colors ${
                      tool === t.id ? "bg-[#7BA7D4]/15 text-[#427AB5]" : "text-zinc-500 hover:bg-zinc-50"
                    }`}
                  >
                    <Icon size={15} />
                  </button>
                );
              })}
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              <p className="body-font text-[10px] font-semibold uppercase tracking-wider text-zinc-400 px-1.5 mb-1.5">
                Layers
              </p>
              {layers.length === 0 ? (
                <p className="body-font text-[11px] text-zinc-300 px-1.5">No objects yet.</p>
              ) : (
                <div className="space-y-0.5">
                  {layers.map((obj, i) => (
                    <div
                      key={i}
                      onClick={() => selectLayer(obj)}
                      className={`flex items-center gap-1.5 px-1.5 py-1.5 rounded-md cursor-pointer group ${
                        selected === obj ? "bg-[#7BA7D4]/15" : "hover:bg-zinc-50"
                      }`}
                    >
                      <span className="body-font text-[11px] text-zinc-600 truncate flex-1">
                        {obj.data?.placeholder
                          ? DYNAMIC_FIELDS.find((f) => f.token === obj.data.placeholder)?.label ??
                            obj.data.placeholder
                          : obj.type === "textbox" || obj.type === "text"
                            ? obj.text?.slice(0, 24) || "Text"
                            : obj.type}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleVisible(obj);
                        }}
                        className="text-zinc-300 hover:text-zinc-600 opacity-0 group-hover:opacity-100"
                      >
                        {obj.visible === false ? <EyeOff size={12} /> : <Eye size={12} />}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* Center: canvas */}
          <div
            ref={canvasContainerRef}
            className="flex-1 overflow-auto flex items-center justify-center p-10 [background-image:radial-gradient(#e4e4e7_1px,transparent_1px)] [background-size:16px_16px]"
          >
            <div className="shadow-[0_1px_3px_rgba(0,0,0,0.15),0_8px_24px_rgba(0,0,0,0.08)]">
              <canvas ref={canvasElRef} />
            </div>
          </div>

          {/* Right: properties */}
          <aside className="w-64 shrink-0 border-l border-zinc-200 bg-white overflow-y-auto p-3 space-y-4">
            <div className={`${panelCls} p-3 space-y-2`}>
              <p className="body-font text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Background ({side})
              </p>
              <input
                type="color"
                value={bgColor}
                onChange={(e) => updateBackgroundColor(e.target.value)}
                className="h-8 w-full rounded border border-zinc-200 cursor-pointer"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => bgFileInputRef.current?.click()}
                  className="flex-1 body-font text-[11px] font-semibold text-zinc-600 bg-zinc-50 border border-zinc-200 rounded-md py-1.5 hover:bg-zinc-100 transition-colors"
                >
                  {hasBgImage ? "Replace image" : "Upload image"}
                </button>
                {hasBgImage && (
                  <button
                    onClick={removeBackgroundImage}
                    className="body-font text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-md px-2.5 hover:bg-rose-100 transition-colors"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            {!selected ? (
              <p className="body-font text-[11px] text-zinc-300 px-1">
                Select an object to edit its properties.
              </p>
            ) : (
              <>
                <div className={`${panelCls} p-3 space-y-2`}>
                  <p className="body-font text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Position &amp; Size
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="body-font text-[10px] text-zinc-400">X</span>
                      <input
                        type="number"
                        className={inputCls}
                        value={Math.round(selected.left ?? 0)}
                        onChange={(e) => updateSelected({ left: Number(e.target.value) })}
                      />
                    </label>
                    <label className="block">
                      <span className="body-font text-[10px] text-zinc-400">Y</span>
                      <input
                        type="number"
                        className={inputCls}
                        value={Math.round(selected.top ?? 0)}
                        onChange={(e) => updateSelected({ top: Number(e.target.value) })}
                      />
                    </label>
                    <label className="block">
                      <span className="body-font text-[10px] text-zinc-400">Width</span>
                      <input
                        type="number"
                        className={inputCls}
                        value={Math.round(selected.getScaledWidth?.() ?? 0)}
                        onChange={(e) => {
                          const w = Number(e.target.value);
                          const base = selected.width || 1;
                          updateSelected({ scaleX: w / base });
                        }}
                      />
                    </label>
                    <label className="block">
                      <span className="body-font text-[10px] text-zinc-400">Height</span>
                      <input
                        type="number"
                        className={inputCls}
                        value={Math.round(selected.getScaledHeight?.() ?? 0)}
                        onChange={(e) => {
                          const h = Number(e.target.value);
                          const base = selected.height || 1;
                          updateSelected({ scaleY: h / base });
                        }}
                      />
                    </label>
                    <label className="block">
                      <span className="body-font text-[10px] text-zinc-400">Rotation</span>
                      <input
                        type="number"
                        className={inputCls}
                        value={Math.round(selected.angle ?? 0)}
                        onChange={(e) => updateSelected({ angle: Number(e.target.value) })}
                      />
                    </label>
                    <label className="block">
                      <span className="body-font text-[10px] text-zinc-400">Opacity %</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        className={inputCls}
                        value={Math.round((selected.opacity ?? 1) * 100)}
                        onChange={(e) =>
                          updateSelected({ opacity: Math.min(1, Math.max(0, Number(e.target.value) / 100)) })
                        }
                      />
                    </label>
                  </div>
                </div>

                {"fill" in selected && (
                  <div className={`${panelCls} p-3 space-y-2`}>
                    <p className="body-font text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      Fill
                    </p>
                    <input
                      type="color"
                      value={typeof selected.fill === "string" ? selected.fill : "#000000"}
                      onChange={(e) => updateSelected({ fill: e.target.value })}
                      className="h-8 w-full rounded border border-zinc-200 cursor-pointer"
                    />
                  </div>
                )}

                {"stroke" in selected && (
                  <div className={`${panelCls} p-3 space-y-2`}>
                    <p className="body-font text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      Stroke
                    </p>
                    <div className="grid grid-cols-2 gap-2 items-center">
                      <input
                        type="color"
                        value={typeof selected.stroke === "string" ? selected.stroke : "#000000"}
                        onChange={(e) => updateSelected({ stroke: e.target.value })}
                        className="h-8 w-full rounded border border-zinc-200 cursor-pointer"
                      />
                      <input
                        type="number"
                        min={0}
                        className={inputCls}
                        value={selected.strokeWidth ?? 0}
                        onChange={(e) => updateSelected({ strokeWidth: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                )}

                {selected.type === "rect" && (
                  <div className={`${panelCls} p-3 space-y-2`}>
                    <p className="body-font text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      Corner Radius
                    </p>
                    <input
                      type="number"
                      min={0}
                      className={inputCls}
                      value={selected.rx ?? 0}
                      onChange={(e) => {
                        const r = Number(e.target.value);
                        updateSelected({ rx: r, ry: r });
                      }}
                    />
                  </div>
                )}

                {isText && (
                  <div className={`${panelCls} p-3 space-y-2`}>
                    <p className="body-font text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      Text
                    </p>
                    <textarea
                      className={`${inputCls} h-16 resize-none`}
                      value={selected.text}
                      onChange={(e) => updateSelected({ text: e.target.value })}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="body-font text-[10px] text-zinc-400">Font size</span>
                        <input
                          type="number"
                          className={inputCls}
                          value={selected.fontSize ?? 16}
                          onChange={(e) => updateSelected({ fontSize: Number(e.target.value) })}
                        />
                      </label>
                      <label className="block">
                        <span className="body-font text-[10px] text-zinc-400">Font family</span>
                        <select
                          className={inputCls}
                          value={selected.fontFamily ?? "Arial"}
                          onChange={(e) => updateSelected({ fontFamily: e.target.value })}
                        >
                          {["Arial", "Georgia", "Times New Roman", "Courier New", "Verdana"].map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() =>
                          updateSelected({ fontWeight: selected.fontWeight === "bold" ? "normal" : "bold" })
                        }
                        className={`flex-1 body-font text-xs font-bold rounded-md py-1.5 transition-colors ${
                          selected.fontWeight === "bold"
                            ? "bg-[#7BA7D4]/15 text-[#427AB5]"
                            : "bg-zinc-50 text-zinc-500 hover:bg-zinc-100"
                        }`}
                      >
                        B
                      </button>
                      <button
                        onClick={() =>
                          updateSelected({ fontStyle: selected.fontStyle === "italic" ? "normal" : "italic" })
                        }
                        className={`flex-1 body-font text-xs italic rounded-md py-1.5 transition-colors ${
                          selected.fontStyle === "italic"
                            ? "bg-[#7BA7D4]/15 text-[#427AB5]"
                            : "bg-zinc-50 text-zinc-500 hover:bg-zinc-100"
                        }`}
                      >
                        I
                      </button>
                      {(["left", "center", "right"] as const).map((a) => (
                        <button
                          key={a}
                          onClick={() => updateSelected({ textAlign: a })}
                          className={`flex-1 body-font text-[10px] font-semibold rounded-md py-1.5 capitalize transition-colors ${
                            selected.textAlign === a
                              ? "bg-[#7BA7D4]/15 text-[#427AB5]"
                              : "bg-zinc-50 text-zinc-500 hover:bg-zinc-100"
                          }`}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className={`${panelCls} p-3 space-y-2`}>
                  <p className="body-font text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Dynamic Field
                  </p>
                  <select
                    className={inputCls}
                    value={selectedPlaceholder}
                    onChange={(e) => bindDynamicField(e.target.value)}
                  >
                    <option value="">Static (no binding)</option>
                    {DYNAMIC_FIELDS.map((f) => (
                      <option key={f.token} value={f.token}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                  <p className="body-font text-[10px] text-zinc-400">
                    Bound objects are swapped with real student/school data when Atlas prints the card.
                  </p>
                </div>

                <div className={`${panelCls} p-3 space-y-2`}>
                  <p className="body-font text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    Layer Order
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => reorderSelected("front")}
                      className="body-font text-[11px] font-semibold text-zinc-600 bg-zinc-50 border border-zinc-200 rounded-md py-1.5 hover:bg-zinc-100 transition-colors"
                    >
                      Bring to Front
                    </button>
                    <button
                      onClick={() => reorderSelected("back")}
                      className="body-font text-[11px] font-semibold text-zinc-600 bg-zinc-50 border border-zinc-200 rounded-md py-1.5 hover:bg-zinc-100 transition-colors"
                    >
                      Send to Back
                    </button>
                    <button
                      onClick={() => reorderSelected("forward")}
                      className="body-font text-[11px] font-semibold text-zinc-600 bg-zinc-50 border border-zinc-200 rounded-md py-1.5 hover:bg-zinc-100 transition-colors"
                    >
                      Forward
                    </button>
                    <button
                      onClick={() => reorderSelected("backward")}
                      className="body-font text-[11px] font-semibold text-zinc-600 bg-zinc-50 border border-zinc-200 rounded-md py-1.5 hover:bg-zinc-100 transition-colors"
                    >
                      Backward
                    </button>
                  </div>
                </div>

                <button
                  onClick={deleteSelected}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 text-rose-600 px-3 py-2 body-font text-xs font-semibold hover:bg-rose-50 transition-colors"
                >
                  <Trash2 size={12} /> Delete object
                </button>
              </>
            )}
          </aside>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImagePicked}
      />
      <input
        ref={bgFileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleBackgroundImagePicked}
      />
    </div>
  );
}
