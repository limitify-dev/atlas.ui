/**
 * Exports printable front/back card images for a class as a ZIP:
 *   {ClassCode}/
 *     {studentId}_{lastName}_{firstName}/
 *       front.png
 *       back.png   (omitted if the template has no back design)
 */

import { getActiveCardTemplate, type CardTemplateDesign } from "@/lib/cards";
import { getPromotions } from "@/lib/classrooms";
import { academicYearString } from "@/lib/academic-timelines";
import { getStudents, type Student } from "@/lib/students";
import { renderCardPreview } from "@/lib/cardTemplateRender";
import { studentCardDataMap } from "@/lib/useVirtualCardPreview";

export interface ExportClassCardsOptions {
  gradeId?: string;
  sectionId?: string;
  onProgress?: (done: number, total: number) => void;
  studioTenantId?: string;
}

function isNonEmptyDesign(design: unknown): design is { objects: unknown[] } {
  return (
    !!design &&
    typeof design === "object" &&
    Array.isArray((design as { objects?: unknown[] }).objects) &&
    (design as { objects: unknown[] }).objects.length > 0
  );
}

function canvasToBlob(canvasEl: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvasEl.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to export card image"));
    }, "image/png");
  });
}

async function renderSide(
  design: unknown,
  template: CardTemplateDesign,
  data: Record<string, string | undefined>,
  photoUrl: string | null,
): Promise<Blob | null> {
  if (!isNonEmptyDesign(design)) return null;
  const canvasEl = document.createElement("canvas");
  const canvas = await renderCardPreview({
    canvasEl,
    design,
    widthMm: template.widthMm,
    heightMm: template.heightMm,
    data,
    photoDataUrl: photoUrl,
  });
  const blob = await canvasToBlob(canvasEl);
  canvas.dispose();
  return blob;
}

function sanitize(s: string): string {
  return s.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/^_+|_+$/g, "");
}

function classCode(s: Student): string {
  return sanitize(`${s.gradeCode ?? ""}${s.sectionName ?? ""}`) || "Cards";
}

function studentFolderName(s: Student): string {
  return sanitize(`${s.studentId}_${s.lastName}_${s.firstName}`);
}

export async function exportClassCards({
  gradeId,
  sectionId,
  onProgress,
  studioTenantId,
}: ExportClassCardsOptions): Promise<{ blob: Blob; fileName: string }> {
  const [template, promotions, studentsRes] = await Promise.all([
    getActiveCardTemplate("STUDENT", studioTenantId),
    getPromotions(studioTenantId),
    getStudents({ gradeId, sectionId, hasPhoto: true, limit: 1000 }, undefined, studioTenantId),
  ]);

  if (!template) {
    throw new Error(
      "No default card template is set — ask a Studio admin to design and mark one as default.",
    );
  }

  const students = studentsRes.items ?? [];
  if (students.length === 0) {
    throw new Error("No students with a photo match this class filter.");
  }

  const items = promotions.items ?? [];
  const activePromotion = items.find((p) => p.isActive) ?? items[0];
  const academicYear = activePromotion ? academicYearString(activePromotion) : null;

  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();
  const folderName = classCode(students[0]);
  const classFolder = zip.folder(folderName)!;

  for (let i = 0; i < students.length; i++) {
    const s = students[i];
    const data = studentCardDataMap(s, academicYear);
    const photoUrl = s.photoUrl ?? null;
    const [frontBlob, backBlob] = await Promise.all([
      renderSide(template.design?.front, template, data, photoUrl),
      renderSide(template.design?.back, template, data, photoUrl),
    ]);

    const studentFolder = classFolder.folder(studentFolderName(s))!;
    if (frontBlob) studentFolder.file("front.png", frontBlob);
    if (backBlob) studentFolder.file("back.png", backBlob);

    onProgress?.(i + 1, students.length);
  }

  const blob = await zip.generateAsync({ type: "blob" });
  return { blob, fileName: `${folderName}_cards.zip` };
}
