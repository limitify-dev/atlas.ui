/**
 * Read-only renderer for a Studio CardTemplate design — used by the
 * e-Registration virtual-card preview. Reuses the exact Fabric.js JSON shape
 * and `data.placeholder` token scheme established by the Studio card editor
 * (see atlas.ui/src/app/(app)/studio/card-templates/[id]/editor/page.tsx):
 * top-level objects carry a `data.placeholder` token — plain text objects for
 * text-kind fields, and a Group([rect, label]) for the photo/QR placeholders.
 *
 * This is intentionally a one-shot render (call again to re-render), not a
 * live/interactive canvas — there is no editing here.
 */

// Must match the editor's constant exactly so preview and design stay pixel-for-pixel consistent.
export const PX_PER_MM = 11.811;

export type CardTemplateData = Partial<Record<string, string>>;

export interface RenderCardPreviewOptions {
  canvasEl: HTMLCanvasElement;
  design: unknown; // one side's Fabric JSON, e.g. template.design.front
  widthMm: number;
  heightMm: number;
  /** text-kind placeholder token -> value, e.g. { "student.name": "Jane Doe" } */
  data: CardTemplateData;
  /** data URL for the student.photo placeholder; omit to leave the placeholder box visible */
  photoDataUrl?: string | null;
  /** data URL for the tenant.logo placeholder; omit to leave the placeholder box visible */
  logoDataUrl?: string | null;
}

function isBlankDesign(design: unknown): design is { objects: unknown[] } {
  return (
    !!design &&
    typeof design === "object" &&
    Array.isArray((design as { objects?: unknown[] }).objects)
  );
}

/**
 * Renders `design` onto `canvasEl` with placeholders substituted. Returns the
 * Fabric canvas instance — call `.dispose()` on it before rendering again or
 * unmounting, to avoid leaking canvases.
 */
export async function renderCardPreview({
  canvasEl,
  design,
  widthMm,
  heightMm,
  data,
  photoDataUrl,
  logoDataUrl,
}: RenderCardPreviewOptions): Promise<any> {
  const fabricModule = await import("fabric");

  const widthPx = Math.round(widthMm * PX_PER_MM);
  const heightPx = Math.round(heightMm * PX_PER_MM);

  const canvas = new fabricModule.Canvas(canvasEl, {
    width: widthPx,
    height: heightPx,
    backgroundColor: "#ffffff",
    selection: false,
  });

  if (isBlankDesign(design)) {
    await canvas.loadFromJSON(design);
  }

  const photoSources: Record<string, string | null | undefined> = {
    "student.photo": photoDataUrl,
    "tenant.logo": logoDataUrl,
  };

  for (const obj of [...canvas.getObjects()] as any[]) {
    const token: string | undefined = obj.data?.placeholder;
    if (!token) continue;

    obj.selectable = false;
    obj.evented = false;

    if (token in photoSources) {
      const src = photoSources[token];
      if (!src) continue; // no captured image yet — leave the placeholder box visible
      const center = obj.getCenterPoint ? obj.getCenterPoint() : { x: (obj.left ?? 0), y: (obj.top ?? 0) };
      const angle = obj.angle ?? 0;
      const targetW = obj.getScaledWidth ? obj.getScaledWidth() : (obj.width ?? 100);
      const targetH = obj.getScaledHeight ? obj.getScaledHeight() : (obj.height ?? 100);

      canvas.remove(obj);
      // crossOrigin is required for photoUrl (a real cross-origin Supabase
      // URL, not a data: URL) — without it the canvas is "tainted" and any
      // later toBlob()/toDataURL() (export, print) throws a SecurityError.
      // Supabase Storage serves public objects with ACAO: *, so this succeeds.
      const img = await fabricModule.FabricImage.fromURL(src, { crossOrigin: "anonymous" });
      // "Cover" fit: scale uniformly (no stretch/distortion) so the image
      // fills the placeholder box, then clip the overflow to that box —
      // matches CSS object-fit: cover, since a webcam capture's aspect
      // ratio rarely matches the placeholder's.
      const scale = Math.max(
        targetW / (img.width || targetW),
        targetH / (img.height || targetH),
      );
      img.set({
        left: center.x,
        top: center.y,
        originX: "center",
        originY: "center",
        angle,
        scaleX: scale,
        scaleY: scale,
        selectable: false,
        evented: false,
        clipPath: new fabricModule.Rect({
          width: targetW / scale,
          height: targetH / scale,
          originX: "center",
          originY: "center",
        }),
      });
      canvas.add(img);
      continue;
    }

    if (typeof obj.text === "string") {
      const value = data[token];
      if (value !== undefined) obj.set("text", value);
    }
  }

  canvas.renderAll();
  return canvas;
}
