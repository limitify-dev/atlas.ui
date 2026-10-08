"use client";

import { Loader2, X } from "lucide-react";
import type { Student } from "@/lib/students";
import { useVirtualCardPreview } from "@/lib/useVirtualCardPreview";

/**
 * Read-only preview of a student's virtual ID card, using their already-saved
 * photo — no camera involved. Used from the "Ready to Print" roster so staff
 * can see what will actually print without re-opening the capture flow.
 */
export default function CardPreviewModal({
  student,
  onClose,
  tenantId,
}: {
  student: Student;
  onClose: () => void;
  tenantId?: string;
}) {
  const { canvasRef, template, templateLoaded } = useVirtualCardPreview(
    student,
    student.photoUrl ?? null,
    tenantId,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6"
      onMouseDown={onClose}
    >
      <div
        className="flex flex-col items-center gap-4"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex w-full items-center justify-between gap-6">
          <div>
            <p className="body-font text-sm font-semibold text-white">
              {student.firstName} {student.lastName}
            </p>
            <p className="body-font text-[11px] text-white/40">{student.studentId}</p>
          </div>
          <button
            onClick={onClose}
            className="text-white/50 hover:text-white transition-colors p-1.5"
          >
            <X size={18} />
          </button>
        </div>

        <div className="rounded-xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.4)] bg-white">
          {!templateLoaded ? (
            <div className="w-[420px] aspect-[85.6/54] flex items-center justify-center">
              <Loader2 size={20} className="animate-spin text-zinc-300" />
            </div>
          ) : template ? (
            <canvas ref={canvasRef} style={{ width: 420, height: "auto" }} />
          ) : (
            <div className="w-[420px] aspect-[85.6/54] flex flex-col items-center justify-center gap-2 p-6 text-center">
              <p className="body-font text-xs text-zinc-400">
                No default card template is set yet — ask a Studio admin to design and mark one
                as default.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
