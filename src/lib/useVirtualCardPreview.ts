"use client";

import { useEffect, useRef, useState } from "react";
import { getActiveCardTemplate, type CardTemplateDesign } from "@/lib/cards";
import { getPromotions } from "@/lib/classrooms";
import { academicYearString } from "@/lib/academic-timelines";
import { renderCardPreview, type CardTemplateData } from "@/lib/cardTemplateRender";
import type { Student } from "@/lib/students";

function titleCase(s?: string | null) {
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

export function studentCardDataMap(student: Student, academicYear?: string | null): CardTemplateData {
  // Class code, not the full names — e.g. grade code "S1" + section "A" -> "S1A".
  const classCode = `${student.gradeCode ?? ""}${student.sectionName ?? ""}`;
  return {
    "student.name": `${student.firstName} ${student.lastName}`.trim(),
    "student.class": classCode || undefined,
    "student.studentId": student.studentId,
    "student.gender": student.gender ? student.gender.charAt(0).toUpperCase() : undefined,
    "student.program": titleCase(student.program) || undefined,
    "tenant.academicYear": academicYear || undefined,
  };
}

/**
 * Renders a student's virtual ID card onto a canvas, given whatever photo
 * source is currently available (a live webcam capture's data URL, or the
 * student's already-saved photoUrl for a read-only preview). Shared by
 * PhotoCaptureModal (capture flow) and CardPreviewModal (read-only preview).
 */
export function useVirtualCardPreview(
  student: Student,
  photoUrl: string | null | undefined,
  studioTenantId?: string,
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<any>(null);
  const [template, setTemplate] = useState<CardTemplateDesign | null>(null);
  const [templateLoaded, setTemplateLoaded] = useState(false);
  const [academicYear, setAcademicYear] = useState<string | null>(null);

  // Template
  useEffect(() => {
    let cancelled = false;
    getActiveCardTemplate("STUDENT", studioTenantId)
      .then((t) => {
        if (!cancelled) setTemplate(t);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setTemplateLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [studioTenantId]);

  // Current academic year — tracked via the active Promotion (cohort
  // container), not Academic Timelines (term/exam windows — a separate,
  // often-unconfigured concept).
  useEffect(() => {
    let cancelled = false;
    getPromotions(studioTenantId)
      .then((r) => {
        const items = r.items ?? [];
        const active = items.find((p) => p.isActive) ?? items[0];
        if (!cancelled) setAcademicYear(active ? academicYearString(active) : null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [studioTenantId]);

  // Render whenever the template, photo, or academic year changes.
  useEffect(() => {
    if (!templateLoaded || !canvasRef.current) return;
    let cancelled = false;
    (async () => {
      fabricCanvasRef.current?.dispose();
      fabricCanvasRef.current = null;
      if (!template?.design?.front) return;
      const canvas = await renderCardPreview({
        canvasEl: canvasRef.current!,
        design: template.design.front,
        widthMm: template.widthMm,
        heightMm: template.heightMm,
        data: studentCardDataMap(student, academicYear),
        photoDataUrl: photoUrl,
      });
      if (cancelled) canvas.dispose();
      else fabricCanvasRef.current = canvas;
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateLoaded, template, photoUrl, academicYear, student.id]);

  useEffect(() => {
    return () => {
      fabricCanvasRef.current?.dispose();
    };
  }, []);

  return { canvasRef, template, templateLoaded };
}
