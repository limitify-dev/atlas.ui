"use client";

import { useEffect, useState, useRef } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { api } from "@/lib/api";

type ApiPromotion = {
  id: string;
  name: string;
  isActive: boolean;
  entryYear: number;
};

export type BulkUploadType = "students" | "teachers" | "cards";

interface BulkUploadModalProps {
  type: BulkUploadType;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function BulkUploadModal({
  type,
  isOpen,
  onClose,
  onSuccess,
}: BulkUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{
    success: number;
    created?: number;
    updated?: number;
    failed: number;
    errors: Array<
      | string
      | { sheet?: string; row?: number; error?: string; message?: string }
    >;
    cohort?: { id: string; name: string } | null;
    classroomsLinked?: number;
    bySheet?: {
      sheet: string;
      created: number;
      updated: number;
      failed: number;
    }[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Cohort (promotion) to link imported students to — students only
  const [promotions, setPromotions] = useState<ApiPromotion[]>([]);
  const [selectedPromotionId, setSelectedPromotionId] = useState<string>("");

  const endpoint = `/${type}`;
  const templateName = `${type.slice(0, -1)}_import_template.xlsx`;

  useEffect(() => {
    if (!isOpen || type !== "students") return;
    api
      .get<ApiPromotion[]>("/promotions")
      .then((res) => {
        const list = ((res as any).data ?? []) as ApiPromotion[];
        setPromotions(list);
        const active = list.find((p) => p.isActive);
        setSelectedPromotionId(active?.id ?? "");
      })
      .catch(() => setPromotions([]));
  }, [isOpen, type]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setError(null);
    }
  }

  async function handleDownloadTemplate() {
    try {
      const response = await fetch(
        `/api/atlas${endpoint}/bulk-upload-template`,
        {
          credentials: "include",
        },
      );

      if (!response.ok) throw new Error("Failed to download template");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = templateName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (e) {
      setError("Failed to download template");
    }
  }

  async function handleUpload() {
    if (!selectedFile) {
      setError("Please select a file");
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const query =
        type === "students" && selectedPromotionId
          ? `?promotionId=${encodeURIComponent(selectedPromotionId)}`
          : "";
      const response = await fetch(
        `/api/atlas${endpoint}/bulk-upload${query}`,
        {
          method: "POST",
          body: formData,
          credentials: "include",
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Upload failed");
      }

      const result = await response.json();
      setUploadResult(result);

      setTimeout(() => {
        onSuccess();
        onClose();
      }, 2000);
    } catch (e: any) {
      setError(e.message || "Upload failed");
    } finally {
      setIsUploading(false);
    }
  }

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
            <h2 className="atlas-font text-base font-black text-[#1A1020] tracking-tight">
              Import {type.charAt(0).toUpperCase() + type.slice(1)}
            </h2>
            <button
              onClick={onClose}
              className="text-zinc-400 hover:text-zinc-700 transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          {uploadResult ? (
            /* Success State */
            <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
              <CheckCircle2 size={40} className="text-emerald-500" />
              <p className="atlas-font text-base font-black text-[#1A1020]">
                Import completed!
              </p>
              <div className="body-font text-sm text-zinc-600 space-y-1">
                <p>
                  {uploadResult.created != null ||
                  uploadResult.updated != null ? (
                    <>
                      <span className="font-semibold text-emerald-600">
                        {uploadResult.created ?? 0}
                      </span>{" "}
                      created
                      {" · "}
                      <span className="font-semibold text-[#406AAF]">
                        {uploadResult.updated ?? 0}
                      </span>{" "}
                      updated
                    </>
                  ) : (
                    <>
                      <span className="font-semibold text-emerald-600">
                        {uploadResult.success}
                      </span>{" "}
                      records imported
                    </>
                  )}
                </p>
                {uploadResult.failed > 0 && (
                  <p>
                    <span className="font-semibold text-amber-600">
                      {uploadResult.failed}
                    </span>{" "}
                    rows skipped
                  </p>
                )}
                {uploadResult.bySheet && uploadResult.bySheet.length > 0 && (
                  <div className="mx-auto max-h-32 w-full max-w-xs overflow-y-auto rounded-lg border border-zinc-100 bg-zinc-50/60 p-2 text-left">
                    {uploadResult.bySheet.map((s) => (
                      <p
                        key={s.sheet}
                        className="body-font text-xs text-zinc-500"
                      >
                        <span className="font-semibold text-[#1A1020]">
                          {s.sheet}
                        </span>
                        {" — "}
                        {s.created} new · {s.updated} updated
                        {s.failed ? ` · ${s.failed} skipped` : ""}
                      </p>
                    ))}
                  </div>
                )}
                {uploadResult.cohort && (
                  <p className="text-zinc-500">
                    Linked to{" "}
                    <span className="font-semibold text-[#406AAF]">
                      {uploadResult.cohort.name}
                    </span>
                    {uploadResult.classroomsLinked
                      ? ` · ${uploadResult.classroomsLinked} classroom${uploadResult.classroomsLinked === 1 ? "" : "s"} linked`
                      : ""}
                  </p>
                )}
              </div>
              {uploadResult.errors && uploadResult.errors.length > 0 && (
                <div className="w-full text-left bg-rose-50 border border-rose-100 rounded-lg p-3 max-h-32 overflow-y-auto">
                  <p className="body-font text-xs font-semibold text-rose-600 mb-2">
                    Errors:
                  </p>
                  <ul className="space-y-1">
                    {uploadResult.errors.slice(0, 5).map((err, i) => (
                      <li key={i} className="body-font text-xs text-rose-600">
                        {typeof err === "string"
                          ? err
                          : [
                              err.sheet,
                              err.row ? `row ${err.row}` : null,
                              err.error || err.message,
                            ]
                              .filter(Boolean)
                              .join(" · ") || JSON.stringify(err)}
                      </li>
                    ))}
                  </ul>
                  {uploadResult.errors.length > 5 && (
                    <p className="body-font text-xs text-rose-500 mt-2">
                      +{uploadResult.errors.length - 5} more errors
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Upload Form */
            <div className="p-6 space-y-4">
              {/* Cohort (academic year) — students only */}
              {type === "students" && (
                <div className="rounded-lg border border-zinc-200 bg-white p-4">
                  <label className="body-font text-sm font-medium text-[#1A1020]">
                    Link to academic year (cohort)
                  </label>
                  <p className="body-font text-xs text-zinc-400 mt-0.5 mb-2">
                    Imported students and their classrooms are linked to this
                    cohort.
                  </p>
                  {promotions.length === 0 ? (
                    <p className="body-font text-xs text-amber-600">
                      No academic years found. Students will be linked by their
                      classroom’s cohort if set.
                    </p>
                  ) : (
                    <select
                      value={selectedPromotionId}
                      onChange={(e) => setSelectedPromotionId(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-[#1A1020] outline-none focus:border-[#406AAF]"
                    >
                      <option value="">Use classroom’s current cohort</option>
                      {promotions.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                          {p.isActive ? " (Active)" : ""}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/* Template Download */}
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
                <p className="body-font text-sm font-medium text-[#1A1020] mb-2">
                  Need a template?
                </p>
                <button
                  onClick={handleDownloadTemplate}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 body-font text-sm font-medium text-[#1A1020] hover:bg-zinc-50 transition-colors"
                >
                  <Download size={14} />
                  Download Template
                </button>
              </div>

              {/* File Input */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-zinc-300 rounded-lg p-8 text-center cursor-pointer hover:border-[#406AAF] hover:bg-[#406AAF]/5 transition-all"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {selectedFile ? (
                  <div className="space-y-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 mx-auto">
                      <CheckCircle2 size={20} className="text-emerald-600" />
                    </div>
                    <p className="body-font text-sm font-semibold text-[#1A1020]">
                      {selectedFile.name}
                    </p>
                    <p className="body-font text-xs text-zinc-400">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#406AAF]/10 mx-auto">
                      <Upload size={20} className="text-[#406AAF]" />
                    </div>
                    <p className="body-font text-sm font-semibold text-[#1A1020]">
                      Click to select file
                    </p>
                    <p className="body-font text-xs text-zinc-400">
                      Excel (.xlsx, .xls) or CSV files
                    </p>
                  </div>
                )}
              </div>

              {/* Error */}
              {error && (
                <div className="flex gap-3 rounded-lg bg-rose-50 border border-rose-100 p-3">
                  <AlertCircle
                    size={16}
                    className="text-rose-600 shrink-0 mt-0.5"
                  />
                  <p className="body-font text-sm text-rose-600">{error}</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <button
                  onClick={onClose}
                  className="flex-1 body-font text-sm font-medium text-zinc-600 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-lg py-2 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpload}
                  disabled={!selectedFile || isUploading}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 body-font text-sm font-semibold text-white bg-[#1A1020] hover:opacity-90 rounded-lg py-2 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUploading ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Uploading…
                    </>
                  ) : (
                    <>
                      <Upload size={14} />
                      Import
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
