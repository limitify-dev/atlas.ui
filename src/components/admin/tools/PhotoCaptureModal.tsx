"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, RotateCcw, X } from "lucide-react";
import { preload, removeBackground, type Config } from "@imgly/background-removal";
import { updateStudentPhoto, type Student } from "@/lib/students";
import { useVirtualCardPreview } from "@/lib/useVirtualCardPreview";

// GPU (WebGPU/WebGL) inference is much faster where supported; the library
// falls back to CPU silently where it isn't. Shared between preload() and
// removeBackground() so the model warmed during preload actually matches
// what gets used at capture time.
const BG_REMOVAL_CONFIG: Config = { device: "gpu" };

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export default function PhotoCaptureModal({
  student,
  onClose,
  onSaved,
  tenantId,
}: {
  student: Student;
  onClose: () => void;
  onSaved: (updated: Student) => void;
  /** Set when operated from Studio on behalf of a specific tenant. */
  tenantId?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraError, setCameraError] = useState<string | null>(null);
  // The raw frame shows instantly for feedback; capturedDataUrl (background
  // removed) only gets set once processing finishes, so the virtual card
  // preview never briefly shows the un-removed background.
  const [rawFrame, setRawFrame] = useState<string | null>(null);
  const [capturedDataUrl, setCapturedDataUrl] = useState<string | null>(null);
  const [removingBg, setRemovingBg] = useState(false);
  const [bgError, setBgError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const { canvasRef: previewCanvasRef, template, templateLoaded } = useVirtualCardPreview(
    student,
    capturedDataUrl,
    tenantId,
  );

  // Warm the background-removal model the moment the modal opens, so the
  // download/init cost happens while the student is getting positioned
  // instead of after they hit Capture.
  useEffect(() => {
    preload(BG_REMOVAL_CONFIG).catch(() => {});
  }, []);

  // Camera
  useEffect(() => {
    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "user" } })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => setCameraError("Camera access was denied or is unavailable."));
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function handleCapture() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // Mirror horizontally to match the mirrored live preview the user just looked at.
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const raw = canvas.toDataURL("image/jpeg", 0.92);
    setRawFrame(raw);
    setBgError(null);
    setRemovingBg(true);
    try {
      const resultBlob = await removeBackground(raw, BG_REMOVAL_CONFIG);
      setCapturedDataUrl(await blobToDataUrl(resultBlob));
    } catch {
      setBgError("Background removal failed — using the original photo instead.");
      setCapturedDataUrl(raw);
    } finally {
      setRemovingBg(false);
    }
  }

  function handleRetake() {
    setRawFrame(null);
    setCapturedDataUrl(null);
    setSaveError(null);
    setBgError(null);
  }

  async function handleConfirm() {
    if (!capturedDataUrl) return;
    setSaving(true);
    setSaveError(null);
    try {
      const blob = await (await fetch(capturedDataUrl)).blob();
      const ext = blob.type === "image/png" ? "png" : "jpg";
      const file = new File([blob], `profile.${ext}`, { type: blob.type || "image/jpeg" });
      const updated = await updateStudentPhoto(student.id, file, tenantId);
      onSaved(updated);
      onClose();
    } catch {
      setSaveError("Failed to save photo. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0F0A18]">
      <header className="h-14 shrink-0 flex items-center justify-between px-5 border-b border-white/10">
        <div>
          <p className="body-font text-sm font-semibold text-white">
            {student.firstName} {student.lastName}
          </p>
          <p className="body-font text-[11px] text-white/40">
            e-Registration — {student.studentId}
          </p>
        </div>
        <button onClick={onClose} className="text-white/50 hover:text-white transition-colors p-1.5">
          <X size={18} />
        </button>
      </header>

      <div className="flex-1 flex items-center justify-center gap-10 p-8 overflow-auto">
        {/* Live camera / captured still */}
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-[420px] aspect-[4/3] rounded-2xl overflow-hidden bg-black border border-white/10">
            {/* Kept permanently mounted (never swapped for <img>) so its
                srcObject stays attached — retake only needs to hide the
                captured-frame overlay, not re-acquire the camera. */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover [transform:scaleX(-1)]"
            />
            {(capturedDataUrl || rawFrame) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={capturedDataUrl ?? rawFrame ?? undefined}
                alt="Captured"
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
            {removingBg && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60">
                <Loader2 size={20} className="animate-spin text-white" />
                <p className="body-font text-xs text-white/70">Removing background…</p>
              </div>
            )}
            {cameraError && (
              <div className="absolute inset-0 flex items-center justify-center bg-black p-6 text-center">
                <p className="body-font text-sm text-white/50">{cameraError}</p>
              </div>
            )}
          </div>
          {rawFrame ? (
            <div className="flex items-center gap-2">
              <button
                onClick={handleRetake}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 text-white/70 px-4 py-2 body-font text-xs font-semibold hover:bg-white/5 transition-colors disabled:opacity-50"
              >
                <RotateCcw size={13} /> Retake
              </button>
              <button
                onClick={handleConfirm}
                disabled={saving || removingBg || !capturedDataUrl}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#427AB5] px-4 py-2 body-font text-xs font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {saving ? <Loader2 size={13} className="animate-spin" /> : null}
                {saving ? "Saving…" : "Confirm & Save"}
              </button>
            </div>
          ) : (
            <button
              onClick={handleCapture}
              disabled={!!cameraError}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#427AB5] px-5 py-2.5 body-font text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-40"
            >
              <Camera size={15} /> Capture
            </button>
          )}
          {bgError && <p className="body-font text-xs text-amber-400">{bgError}</p>}
          {saveError && <p className="body-font text-xs text-rose-400">{saveError}</p>}
        </div>

        {/* Virtual card preview */}
        <div className="flex flex-col items-center gap-3">
          <p className="body-font text-[11px] font-semibold uppercase tracking-wider text-white/30">
            Virtual Card Preview
          </p>
          <div className="rounded-xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.4)] bg-white">
            {!templateLoaded ? (
              <div className="w-[340px] aspect-[85.6/54] flex items-center justify-center">
                <Loader2 size={18} className="animate-spin text-zinc-300" />
              </div>
            ) : template ? (
              <canvas ref={previewCanvasRef} style={{ width: 340, height: "auto" }} />
            ) : (
              <div className="w-[340px] aspect-[85.6/54] flex flex-col items-center justify-center gap-2 p-4 text-center">
                <p className="body-font text-xs text-zinc-400">
                  No default card template is set yet — ask a Studio admin to design and mark one
                  as default.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
