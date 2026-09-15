"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  GraduationCap,
  ImagePlus,
  Loader2,
  RefreshCw,
  Search,
  Star,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { uploadMomentImages } from "@/lib/moments";
import { getClassrooms, type Classroom } from "@/lib/academics-config";
import {
  Field,
  PrimaryButton,
  GhostButton,
  StepDots,
  fieldInput,
  fieldTextarea,
} from "./connect-ui";

const MAX_PHOTOS = 20;

type PhotoStatus = "uploading" | "done" | "error";
interface StudioPhoto {
  id: string;
  file: File;
  previewUrl: string;
  status: PhotoStatus;
  remoteUrl?: string;
}

export default function MomentStudio({
  onSuccess,
  onCancel,
}: {
  onSuccess?: () => void;
  onCancel?: () => void;
}) {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [photos, setPhotos] = useState<StudioPhoto[]>([]);
  const [title, setTitle] = useState("");
  const [titleTouched, setTitleTouched] = useState(false);
  const [caption, setCaption] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const dragIndex = useRef<number | null>(null);

  // class picker
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [classQuery, setClassQuery] = useState("");
  const [showClassDrop, setShowClassDrop] = useState(false);
  const [selectedClass, setSelectedClass] = useState<Classroom | null>(null);

  useEffect(() => {
    getClassrooms()
      .then((r) => setClassrooms(r.items))
      .catch(() => {});
  }, []);

  useEffect(
    () => () => photos.forEach((p) => URL.revokeObjectURL(p.previewUrl)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const uploadingCount = photos.filter((p) => p.status === "uploading").length;
  const errorCount = photos.filter((p) => p.status === "error").length;
  const allDone = photos.length > 0 && photos.every((p) => p.status === "done");
  const suggestedTitle = selectedClass
    ? `${selectedClass.name} — Moment`
    : caption.slice(0, 48) || "School Moment";
  const finalTitle = titleTouched && title.trim() ? title.trim() : suggestedTitle;
  const canPublish = allDone && !!caption.trim() && !publishing;

  /* ── uploads ─────────────────────────────────────────────── */
  const uploadOne = useCallback(async (photo: StudioPhoto) => {
    setPhotos((cur) =>
      cur.map((p) => (p.id === photo.id ? { ...p, status: "uploading" } : p)),
    );
    try {
      const [url] = await uploadMomentImages([photo.file]);
      setPhotos((cur) =>
        cur.map((p) =>
          p.id === photo.id ? { ...p, status: "done", remoteUrl: url } : p,
        ),
      );
    } catch {
      setPhotos((cur) =>
        cur.map((p) => (p.id === photo.id ? { ...p, status: "error" } : p)),
      );
    }
  }, []);

  const addFiles = useCallback(
    (incoming: FileList | File[] | null) => {
      if (!incoming) return;
      const imgs = Array.from(incoming).filter((f) => f.type.startsWith("image/"));
      if (!imgs.length) return;
      setPhotos((cur) => {
        const room = MAX_PHOTOS - cur.length;
        const next = imgs.slice(0, room).map((file, i) => ({
          id: `${Date.now()}-${i}-${file.name}`,
          file,
          previewUrl: URL.createObjectURL(file),
          status: "uploading" as PhotoStatus,
        }));
        next.forEach((p) => void uploadOne(p));
        return [...cur, ...next];
      });
    },
    [uploadOne],
  );

  const removePhoto = (id: string) =>
    setPhotos((cur) => {
      const gone = cur.find((p) => p.id === id);
      if (gone) URL.revokeObjectURL(gone.previewUrl);
      return cur.filter((p) => p.id !== id);
    });

  const makeCover = (id: string) =>
    setPhotos((cur) => {
      const t = cur.find((p) => p.id === id);
      return t ? [t, ...cur.filter((p) => p.id !== id)] : cur;
    });

  const reorder = (from: number, to: number) =>
    setPhotos((cur) => {
      if (from === to || to < 0 || to >= cur.length) return cur;
      const next = [...cur];
      const [m] = next.splice(from, 1);
      next.splice(to, 0, m);
      return next;
    });

  /* ── publish ─────────────────────────────────────────────── */
  const submit = async (status: "PUBLISHED" | "DRAFT") => {
    if (!allDone || !caption.trim()) {
      setError("Add at least one photo and a caption.");
      return;
    }
    setError("");
    setPublishing(true);
    try {
      await api.post("/moments", {
        title: finalTitle,
        caption: caption.trim(),
        classLabel: selectedClass?.name ?? undefined,
        sectionId: selectedClass?.sectionId ?? undefined,
        photoUrls: photos.map((p) => p.remoteUrl!).filter(Boolean),
        status,
      });
      onSuccess?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to publish moment.");
    } finally {
      setPublishing(false);
    }
  };

  const filteredClassrooms = classrooms.filter((c) =>
    `${c.name} ${c.gradeName}`.toLowerCase().includes(classQuery.toLowerCase()),
  );

  const nextDisabled =
    (step === 0 && (photos.length === 0 || errorCount > 0)) ||
    (step === 1 && !caption.trim());

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-zinc-50">
      {/* ── Top bar ── */}
      <div className="bg-white border-b border-zinc-100 px-6 py-3.5 flex items-center justify-between shrink-0">
        <button
          onClick={() => (step === 0 ? onCancel?.() : setStep((s) => (s - 1) as 0 | 1))}
          className="inline-flex items-center gap-1.5 body-font text-sm font-semibold text-zinc-400 hover:text-[#1A1020] transition-colors"
        >
          <ArrowLeft size={15} /> {step === 0 ? "Cancel" : "Back"}
        </button>
        <p className="atlas-font text-sm font-black text-[#1A1020]">
          {step === 2 ? "Review & publish" : "New moment"}
        </p>
        {step < 2 ? (
          <button
            onClick={() => setStep((s) => (s + 1) as 1 | 2)}
            disabled={nextDisabled}
            className="body-font text-sm font-bold text-[#427AB5] disabled:text-zinc-300 transition-colors"
          >
            Next
          </button>
        ) : (
          <span className="w-10" />
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto w-full px-6 py-6">
          {error && (
            <p className="mb-4 body-font text-xs text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}

          {/* ── Step 1 — Photos ── */}
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <p className="atlas-font text-xl font-black text-[#1A1020]">
                  Add photos
                </p>
                <p className="body-font text-sm text-zinc-400 mt-0.5">
                  Up to {MAX_PHOTOS}. The first photo is the cover — drag to
                  reorder, hover to set a new cover or remove.
                </p>
              </div>

              {photos.length === 0 ? (
                <label
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    addFiles(e.dataTransfer.files);
                  }}
                  className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-zinc-200 bg-white hover:border-[#427AB5]/50 hover:bg-[#427AB5]/[0.03] cursor-pointer transition-colors py-16"
                >
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={(e) => addFiles(e.target.files)}
                  />
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100">
                    <ImagePlus size={24} className="text-zinc-400" />
                  </div>
                  <div className="text-center">
                    <p className="body-font text-sm font-semibold text-zinc-700">
                      Drop photos here, or click to browse
                    </p>
                    <p className="body-font text-xs text-zinc-400 mt-0.5">
                      JPEG · PNG · WebP — up to 10 MB each
                    </p>
                  </div>
                </label>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2.5">
                    {photos.map((p, i) => (
                      <div
                        key={p.id}
                        draggable
                        onDragStart={() => (dragIndex.current = i)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragIndex.current !== null)
                            reorder(dragIndex.current, i);
                          dragIndex.current = null;
                        }}
                        className="group relative aspect-square rounded-xl overflow-hidden bg-zinc-100 ring-1 ring-zinc-200 cursor-grab active:cursor-grabbing"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.previewUrl}
                          alt=""
                          className="w-full h-full object-cover"
                        />

                        {p.status === "uploading" && (
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                            <Loader2 size={18} className="text-white animate-spin" />
                          </div>
                        )}
                        {p.status === "error" && (
                          <button
                            onClick={() => uploadOne(p)}
                            className="absolute inset-0 bg-rose-600/70 flex flex-col items-center justify-center gap-1 text-white body-font text-[11px] font-semibold"
                          >
                            <RefreshCw size={16} /> Retry
                          </button>
                        )}

                        {i === 0 && (
                          <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 body-font text-[9px] font-bold bg-black/55 text-white px-1.5 py-0.5 rounded-full">
                            <Star size={8} className="fill-white" /> Cover
                          </span>
                        )}

                        <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {i !== 0 && (
                            <button
                              onClick={() => makeCover(p.id)}
                              title="Set as cover"
                              className="h-6 w-6 flex items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75"
                            >
                              <Star size={11} />
                            </button>
                          )}
                          <button
                            onClick={() => removePhoto(p.id)}
                            title="Remove"
                            className="h-6 w-6 flex items-center justify-center rounded-full bg-black/55 text-white hover:bg-rose-600"
                          >
                            <X size={11} />
                          </button>
                        </div>
                      </div>
                    ))}

                    {photos.length < MAX_PHOTOS && (
                      <label className="aspect-square rounded-xl border-2 border-dashed border-zinc-200 flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-[#427AB5]/50 hover:bg-[#427AB5]/[0.03] transition-colors">
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="sr-only"
                          onChange={(e) => addFiles(e.target.files)}
                        />
                        <ImagePlus size={18} className="text-zinc-400" />
                        <span className="body-font text-[11px] text-zinc-400">
                          Add more
                        </span>
                      </label>
                    )}
                  </div>

                  <p className="body-font text-[11px] text-zinc-400">
                    {photos.length} photo{photos.length !== 1 && "s"}
                    {uploadingCount > 0 && ` · ${uploadingCount} uploading`}
                    {errorCount > 0 && ` · ${errorCount} failed`}
                  </p>
                </>
              )}
            </div>
          )}

          {/* ── Step 2 — Details ── */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <p className="atlas-font text-xl font-black text-[#1A1020]">
                  Describe it
                </p>
                <p className="body-font text-sm text-zinc-400 mt-0.5">
                  A caption is required. Everything else is optional.
                </p>
              </div>

              <Field label="Caption">
                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  rows={3}
                  placeholder="Share what happened in this moment…"
                  className={fieldTextarea}
                />
              </Field>

              <Field label="Title" hint="defaults to a suggestion">
                <input
                  value={titleTouched ? title : suggestedTitle}
                  onChange={(e) => {
                    setTitleTouched(true);
                    setTitle(e.target.value);
                  }}
                  className={fieldInput}
                />
              </Field>

              <div className="relative">
                <Field label="Class" hint="optional — leave blank for whole school">
                  <div className="relative">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                    />
                    <input
                      value={selectedClass ? selectedClass.name : classQuery}
                      onChange={(e) => {
                        setSelectedClass(null);
                        setClassQuery(e.target.value);
                        setShowClassDrop(true);
                      }}
                      onFocus={() => setShowClassDrop(true)}
                      placeholder="Search class — e.g. P5, S3 MCB"
                      className={cn(fieldInput, "pl-9 pr-9")}
                    />
                    {selectedClass ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedClass(null);
                          setClassQuery("");
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                      >
                        <X size={13} />
                      </button>
                    ) : (
                      <ChevronDown
                        size={13}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                      />
                    )}
                  </div>
                </Field>

                {showClassDrop && !selectedClass && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setShowClassDrop(false)}
                    />
                    <div className="absolute z-20 mt-1 w-full bg-white rounded-xl border border-zinc-200 shadow-lg overflow-hidden max-h-52 overflow-y-auto">
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setSelectedClass(null);
                          setClassQuery("");
                          setShowClassDrop(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 body-font text-sm text-left hover:bg-zinc-50"
                      >
                        <span className="h-7 w-7 flex items-center justify-center rounded-lg bg-zinc-100">
                          <Users size={13} className="text-zinc-500" />
                        </span>
                        <div>
                          <p className="font-semibold text-zinc-700">Whole school</p>
                          <p className="text-[11px] text-zinc-400">
                            Visible to everyone
                          </p>
                        </div>
                      </button>
                      {filteredClassrooms.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setSelectedClass(c);
                            setClassQuery("");
                            setShowClassDrop(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 body-font text-sm text-left hover:bg-zinc-50"
                        >
                          <span className="h-7 w-7 flex items-center justify-center rounded-lg bg-[#E8F0FE]">
                            <GraduationCap size={13} className="text-[#2F5FA1]" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-zinc-700 truncate">
                              {c.name}
                            </p>
                            <p className="text-[11px] text-zinc-400">
                              {c.gradeName}
                              {c.teacherName ? ` · ${c.teacherName}` : ""}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ── Step 3 — Review ── */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <p className="atlas-font text-xl font-black text-[#1A1020]">
                  Ready to publish
                </p>
                <p className="body-font text-sm text-zinc-400 mt-0.5">
                  This is how it will appear in Moments.
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-200 overflow-hidden bg-white">
                <div className="relative h-52 bg-zinc-100">
                  {photos[0] && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={photos[0].remoteUrl ?? photos[0].previewUrl}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  )}
                  <span className="absolute top-2.5 right-2.5 body-font text-[10px] font-bold bg-black/50 text-white px-2 py-0.5 rounded-full">
                    {photos.length} photo{photos.length !== 1 && "s"}
                  </span>
                  <div className="absolute bottom-0 inset-x-0 px-4 py-3 bg-linear-to-t from-black/70 to-transparent">
                    <p className="atlas-font text-lg font-black text-white leading-tight">
                      {finalTitle}
                    </p>
                    <p className="body-font text-[11px] text-white/75 mt-0.5">
                      {selectedClass?.name ?? "Whole school"}
                    </p>
                  </div>
                </div>
                <div className="p-4">
                  <p className="body-font text-sm text-zinc-600 leading-relaxed">
                    {caption.trim()}
                  </p>
                </div>
              </div>

              {!allDone && (
                <p className="body-font text-xs text-amber-600 text-center">
                  {uploadingCount > 0
                    ? `${uploadingCount} photo${uploadingCount === 1 ? "" : "s"} still uploading…`
                    : "Some photos still need to finish uploading."}
                </p>
              )}

              <div className="flex flex-col gap-2.5">
                <PrimaryButton
                  onClick={() => submit("PUBLISHED")}
                  disabled={!canPublish}
                  className="w-full py-3"
                >
                  {publishing ? (
                    <>
                      <Loader2 size={15} className="animate-spin" /> Publishing…
                    </>
                  ) : (
                    <>
                      <Check size={15} /> Publish moment
                    </>
                  )}
                </PrimaryButton>
                <GhostButton
                  onClick={() => submit("DRAFT")}
                  disabled={!allDone || !caption.trim() || publishing}
                  className="w-full py-2.5"
                >
                  Save as draft
                </GhostButton>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="shrink-0 py-4 border-t border-zinc-100 bg-white">
        <StepDots total={3} active={step} />
      </div>
    </div>
  );
}
