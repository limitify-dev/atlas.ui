"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getTeacher, updateTeacher } from "@/lib/teachers";
import {
  CheckCircle2,
  Loader2,
  Save,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

const inputCls =
  "w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 body-font text-sm text-[#1A1020] outline-none focus:border-[#406AAF] focus:bg-white transition-colors";
const labelCls = "block body-font text-xs font-medium text-zinc-500 mb-1";
const selectCls =
  "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-zinc-600 outline-none cursor-pointer focus:border-[#406AAF]";

/** Sentinel for bulk-edit selects meaning "don't touch this field". */
const KEEP = "__keep__";

export interface EditableTeacher {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string | null;
  phone?: string | null;
  gender?: string | null;
  department?: string | null;
  joiningDate?: string | Date | null;
  qualification?: string | null;
  specialization?: string | null;
  dateOfBirth?: string | Date | null;
  photoUrl?: string | null;
}

interface Form {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  gender: string;
  department: string;
  joiningDate: string;
  qualification: string;
  specialization: string;
  dateOfBirth: string;
}

function toDateInput(value?: string | Date | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

/**
 * One drawer, three modes:
 *  - `teacher` given            → full single-teacher edit form.
 *  - `ids` with exactly one id   → fetch that teacher, then the same form.
 *  - `ids` with two or more      → bulk edit (department / gender / joining
 *                                  date, "leave unchanged").
 */
export default function EditTeacherDrawer(props: {
  teacher?: EditableTeacher;
  ids?: string[];
  departments?: string[];
  onClose: () => void;
  onSuccess: (updated: unknown) => void;
}) {
  const ids = props.ids ?? [];

  if (props.teacher && ids.length === 0) {
    return (
      <SingleEditTeacherDrawer
        teacher={props.teacher}
        onClose={props.onClose}
        onSuccess={props.onSuccess}
      />
    );
  }
  if (ids.length > 1) {
    return (
      <BulkEditTeacherDrawer
        ids={ids}
        departments={props.departments}
        onClose={props.onClose}
        onSuccess={props.onSuccess}
      />
    );
  }
  if (ids.length === 1) {
    return (
      <SingleByIdEditTeacherDrawer
        id={ids[0]}
        onClose={props.onClose}
        onSuccess={props.onSuccess}
      />
    );
  }
  return null;
}

/** Loads the full record for one id, then shows the single-edit form. */
function SingleByIdEditTeacherDrawer({
  id,
  onClose,
  onSuccess,
}: {
  id: string;
  onClose: () => void;
  onSuccess: (updated: unknown) => void;
}) {
  const [teacher, setTeacher] = useState<EditableTeacher | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    getTeacher(id)
      .then((t) => {
        if (live) setTeacher(t as unknown as EditableTeacher);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [id]);

  if (teacher) {
    return (
      <SingleEditTeacherDrawer
        teacher={teacher}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    );
  }
  return (
    <PendingTeacherDrawer
      onClose={onClose}
      failed={failed}
      failMessage="Couldn't load this teacher."
    />
  );
}

/** Bare drawer shell shown while a record loads or when it fails. */
function PendingTeacherDrawer({
  onClose,
  failed,
  failMessage,
}: {
  onClose: () => void;
  failed: boolean;
  failMessage: string;
}) {
  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/20" onClick={onClose} />
      <div className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col overflow-y-auto bg-white shadow-xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-zinc-100 bg-white px-5 py-4">
          <h2 className="atlas-font text-base font-black tracking-tight text-[#1A1020]">
            Edit Teacher
          </h2>
          <button
            onClick={onClose}
            className="text-zinc-400 transition-colors hover:text-zinc-700"
          >
            <X size={16} />
          </button>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          {failed ? (
            <p className="body-font text-sm text-rose-600">{failMessage}</p>
          ) : (
            <Loader2 size={22} className="animate-spin text-zinc-300" />
          )}
        </div>
      </div>
    </>
  );
}

function SingleEditTeacherDrawer({
  teacher,
  onClose,
  onSuccess,
}: {
  teacher: EditableTeacher;
  onClose: () => void;
  onSuccess: (updated: unknown) => void;
}) {
  const [form, setForm] = useState<Form>({
    firstName: teacher.firstName ?? "",
    lastName: teacher.lastName ?? "",
    email: teacher.email ?? "",
    phone: teacher.phone ?? "",
    gender: (teacher.gender ?? "MALE").toUpperCase(),
    department: teacher.department ?? "",
    joiningDate: toDateInput(teacher.joiningDate),
    qualification: teacher.qualification ?? "",
    specialization: teacher.specialization ?? "",
    dateOfBirth: toDateInput(teacher.dateOfBirth),
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(
    teacher.photoUrl ?? null,
  );
  const [removePhoto, setRemovePhoto] = useState(false);

  function set(field: keyof Form, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function onPickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setRemovePhoto(false);
    setPhotoPreview(URL.createObjectURL(file));
    e.target.value = "";
  }

  function clearPhoto() {
    setPhotoFile(null);
    setPhotoPreview(null);
    setRemovePhoto(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError("First and last name are required.");
      return;
    }
    if (!form.email.trim()) {
      setError("Email is required.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const fd = new FormData();
      const append = (k: string, v: string) => fd.append(k, v);
      append("firstName", form.firstName.trim());
      append("lastName", form.lastName.trim());
      append("email", form.email.trim());
      append("phone", form.phone.trim());
      append("gender", form.gender);
      append("department", form.department.trim());
      append("qualification", form.qualification.trim());
      append("specialization", form.specialization.trim());
      if (form.joiningDate) append("joiningDate", form.joiningDate);
      if (form.dateOfBirth) append("dateOfBirth", form.dateOfBirth);

      if (photoFile) fd.append("photo", photoFile);
      else if (removePhoto) fd.append("removePhoto", "true");

      const updated = await updateTeacher(teacher.id, fd);
      setDone(true);
      setTimeout(() => {
        onSuccess(updated);
        onClose();
      }, 900);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update teacher.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl z-50 flex flex-col overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 sticky top-0 bg-white">
          <h2 className="atlas-font text-base font-black text-[#1A1020] tracking-tight">
            Edit Teacher
          </h2>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-700 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {done ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center">
            <CheckCircle2 size={40} className="text-emerald-500" />
            <p className="atlas-font text-base font-black text-[#1A1020]">
              Saved!
            </p>
            <p className="body-font text-sm text-zinc-400">
              {form.firstName} {form.lastName} has been updated.
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex-1 flex flex-col overflow-y-auto"
          >
            <div className="flex-1 px-5 py-5 space-y-4">
              {/* Photo */}
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-zinc-200 bg-zinc-100 flex items-center justify-center">
                  {photoPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photoPreview}
                      alt="Teacher"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserRound size={24} className="text-zinc-400" />
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 body-font text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
                  >
                    {photoPreview ? "Change photo" : "Add photo"}
                  </button>
                  {photoPreview && (
                    <button
                      type="button"
                      onClick={clearPhoto}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 body-font text-xs font-semibold text-zinc-500 hover:border-rose-200 hover:text-rose-600"
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onPickPhoto}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>
                    First Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    className={inputCls}
                    value={form.firstName}
                    onChange={(e) => set("firstName", e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    Last Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    className={inputCls}
                    value={form.lastName}
                    onChange={(e) => set("lastName", e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>
                  Email <span className="text-rose-400">*</span>
                </label>
                <input
                  type="email"
                  className={inputCls}
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Phone</label>
                  <input
                    className={inputCls}
                    value={form.phone}
                    onChange={(e) => set("phone", e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Gender</label>
                  <select
                    className={selectCls}
                    value={form.gender}
                    onChange={(e) => set("gender", e.target.value)}
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Department</label>
                  <input
                    className={inputCls}
                    value={form.department}
                    onChange={(e) => set("department", e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls}>Joining Date</label>
                  <input
                    type="date"
                    className={inputCls}
                    value={form.joiningDate}
                    onChange={(e) => set("joiningDate", e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Date of Birth</label>
                <input
                  type="date"
                  className={inputCls}
                  value={form.dateOfBirth}
                  onChange={(e) => set("dateOfBirth", e.target.value)}
                />
              </div>

              <div>
                <label className={labelCls}>Qualification</label>
                <input
                  className={inputCls}
                  value={form.qualification}
                  onChange={(e) => set("qualification", e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Specialization</label>
                <input
                  className={inputCls}
                  value={form.specialization}
                  onChange={(e) => set("specialization", e.target.value)}
                />
              </div>

              {error && (
                <p className="body-font text-xs text-rose-600 rounded-lg bg-rose-50 border border-rose-100 px-3 py-2">
                  {error}
                </p>
              )}
            </div>

            <div className="px-5 py-4 border-t border-zinc-100 flex gap-2 sticky bottom-0 bg-white">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 body-font text-sm font-medium text-zinc-600 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-lg py-2 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 inline-flex items-center justify-center gap-1.5 body-font text-sm font-semibold text-white bg-[#1A1020] hover:opacity-90 rounded-lg py-2 transition-opacity disabled:opacity-50"
              >
                <Save size={13} />
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}

/* ─── Bulk edit ─────────────────────────────────────────────────────────── */

function BulkEditTeacherDrawer({
  ids,
  departments,
  onClose,
  onSuccess,
}: {
  ids: string[];
  departments?: string[];
  onClose: () => void;
  onSuccess: (updated: unknown) => void;
}) {
  const [department, setDepartment] = useState(KEEP);
  const [customDept, setCustomDept] = useState("");
  const [gender, setGender] = useState(KEEP);
  const [joiningDate, setJoiningDate] = useState("");

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const payload = useMemo(() => {
    const p: Record<string, string> = {};
    if (department === "__custom__" && customDept.trim())
      p.department = customDept.trim();
    else if (department !== KEEP && department !== "__custom__")
      p.department = department;
    if (gender !== KEEP) p.gender = gender;
    if (joiningDate) p.joiningDate = joiningDate;
    return p;
  }, [department, customDept, gender, joiningDate]);

  const nothingToDo = Object.keys(payload).length === 0;

  async function apply() {
    if (nothingToDo) {
      setError("Pick at least one field to change.");
      return;
    }
    setError(null);
    setRunning(true);
    setProgress(0);
    const errs: string[] = [];
    for (let i = 0; i < ids.length; i++) {
      try {
        const fd = new FormData();
        Object.entries(payload).forEach(([k, v]) => fd.append(k, v));
        await updateTeacher(ids[i], fd);
      } catch (e) {
        errs.push(
          e instanceof Error ? e.message : `Failed to update ${ids[i]}`,
        );
      }
      setProgress(i + 1);
    }
    setFailed(errs);
    setRunning(false);
    if (errs.length === 0) {
      setDone(true);
      setTimeout(() => {
        onSuccess(null);
        onClose();
      }, 900);
    }
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl z-50 flex flex-col overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 sticky top-0 bg-white">
          <h2 className="atlas-font text-base font-black text-[#1A1020] tracking-tight">
            Edit {ids.length} teacher{ids.length === 1 ? "" : "s"}
          </h2>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-700 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {done ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center">
            <CheckCircle2 size={40} className="text-emerald-500" />
            <p className="atlas-font text-base font-black text-[#1A1020]">
              Updated!
            </p>
            <p className="body-font text-sm text-zinc-400">
              {ids.length} teacher{ids.length === 1 ? "" : "s"} changed.
            </p>
          </div>
        ) : (
          <>
            <div className="flex-1 px-5 py-5 space-y-4">
              <p className="body-font text-xs text-zinc-400">
                Only the fields you change are applied. The rest stay as they
                are.
              </p>

              <div>
                <label className={labelCls}>Department</label>
                <select
                  className={selectCls}
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                >
                  <option value={KEEP}>Leave unchanged</option>
                  {(departments ?? [])
                    .filter((d) => d && d !== "All Departments")
                    .map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  <option value="__custom__">Other…</option>
                </select>
                {department === "__custom__" && (
                  <input
                    className={`mt-2 ${inputCls}`}
                    placeholder="Department name"
                    value={customDept}
                    onChange={(e) => setCustomDept(e.target.value)}
                  />
                )}
              </div>

              <div>
                <label className={labelCls}>Gender</label>
                <select
                  className={selectCls}
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                >
                  <option value={KEEP}>Leave unchanged</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                </select>
              </div>

              <div>
                <label className={labelCls}>Joining Date</label>
                <input
                  type="date"
                  className={inputCls}
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                />
              </div>

              {error && (
                <p className="body-font text-xs text-rose-600 rounded-lg bg-rose-50 border border-rose-100 px-3 py-2">
                  {error}
                </p>
              )}
              {running && (
                <p className="body-font text-xs text-zinc-500">
                  Updating {progress} / {ids.length}…
                </p>
              )}
              {!running && failed.length > 0 && (
                <p className="body-font text-xs text-rose-600 rounded-lg bg-rose-50 border border-rose-100 px-3 py-2">
                  {failed.length} of {ids.length} failed. Close and retry those.
                </p>
              )}
            </div>

            <div className="px-5 py-4 border-t border-zinc-100 flex gap-2 sticky bottom-0 bg-white">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 body-font text-sm font-medium text-zinc-600 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-lg py-2 transition-colors"
              >
                {failed.length > 0 ? "Close" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={apply}
                disabled={running || nothingToDo}
                className="flex-1 inline-flex items-center justify-center gap-1.5 body-font text-sm font-semibold text-white bg-[#1A1020] hover:opacity-90 rounded-lg py-2 transition-opacity disabled:opacity-50"
              >
                {running ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Save size={13} />
                )}
                {running ? "Applying…" : "Apply"}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
