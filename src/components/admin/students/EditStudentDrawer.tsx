"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { getStudent, updateStudent } from "@/lib/students";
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

interface Grade {
  id: string;
  name: string;
}

interface Section {
  id: string;
  name: string;
  gradeId: string;
}

interface ParentLike {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string | null;
  relationship?: string | null;
  occupation?: string | null;
  isPrimary?: boolean;
}

/** Loosely-typed — accepts a row from the list or a full `/students/:id` body. */
export interface EditableStudent {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string | null;
  dateOfBirth?: string | Date | null;
  gender?: string | null;
  program?: string | null;
  nationality?: string | null;
  address?: string | null;
  admissionDate?: string | Date | null;
  photoUrl?: string | null;
  gradeId?: string;
  sectionId?: string;
  grade?: { id?: string; name?: string };
  section?: { id?: string; name?: string };
  parents?: ParentLike[];
}

interface Form {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  program: string;
  nationality: string;
  address: string;
  gradeId: string;
  sectionId: string;
  admissionDate: string;
  parentName: string;
  parentEmail: string;
  parentPhone: string;
  relationship: string;
  occupation: string;
  parent2Name: string;
  parent2Email: string;
  parent2Phone: string;
  parent2Relationship: string;
  parent2Occupation: string;
}

function toDateInput(value?: string | Date | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
}

function fullName(p?: ParentLike): string {
  if (!p) return "";
  return [p.firstName, p.lastName].filter(Boolean).join(" ").trim();
}

/**
 * One drawer, three modes:
 *  - `student` given            → full single-student edit form.
 *  - `ids` with exactly one id   → fetch that student, then the same form.
 *  - `ids` with two or more      → bulk edit (grade / section / gender /
 *                                  admission date, "leave unchanged").
 */
export default function EditStudentDrawer(props: {
  student?: EditableStudent;
  ids?: string[];
  onClose: () => void;
  onSuccess: (updated: unknown) => void;
}) {
  const ids = props.ids ?? [];

  if (props.student && ids.length === 0) {
    return (
      <SingleEditStudentDrawer
        student={props.student}
        onClose={props.onClose}
        onSuccess={props.onSuccess}
      />
    );
  }
  if (ids.length > 1) {
    return (
      <BulkEditStudentDrawer
        ids={ids}
        onClose={props.onClose}
        onSuccess={props.onSuccess}
      />
    );
  }
  if (ids.length === 1) {
    return (
      <SingleByIdEditStudentDrawer
        id={ids[0]}
        onClose={props.onClose}
        onSuccess={props.onSuccess}
      />
    );
  }
  return null;
}

/** Loads the full record for one id, then shows the single-edit form. */
function SingleByIdEditStudentDrawer({
  id,
  onClose,
  onSuccess,
}: {
  id: string;
  onClose: () => void;
  onSuccess: (updated: unknown) => void;
}) {
  const [student, setStudent] = useState<EditableStudent | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    getStudent(id)
      .then((s) => {
        if (live) setStudent(s as unknown as EditableStudent);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [id]);

  if (student) {
    return (
      <SingleEditStudentDrawer
        student={student}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    );
  }
  return (
    <PendingDrawer
      title="Edit Student"
      onClose={onClose}
      failed={failed}
      failMessage="Couldn't load this student."
    />
  );
}

/** Bare drawer shell shown while a record loads or when it fails. */
function PendingDrawer({
  title,
  onClose,
  failed,
  failMessage,
}: {
  title: string;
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
            {title}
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

function SingleEditStudentDrawer({
  student,
  onClose,
  onSuccess,
}: {
  student: EditableStudent;
  onClose: () => void;
  onSuccess: (updated: unknown) => void;
}) {
  const primary =
    student.parents?.find((p) => p.isPrimary) ?? student.parents?.[0];
  const secondary = student.parents?.find((p) => p !== primary);

  const [form, setForm] = useState<Form>({
    firstName: student.firstName ?? "",
    lastName: student.lastName ?? "",
    email: student.email ?? "",
    phone: student.phone ?? "",
    dateOfBirth: toDateInput(student.dateOfBirth),
    gender: (student.gender ?? "MALE").toUpperCase(),
    program: (student.program ?? "").toUpperCase(),
    nationality: student.nationality ?? "",
    address: student.address ?? "",
    gradeId: student.gradeId ?? student.grade?.id ?? "",
    sectionId: student.sectionId ?? student.section?.id ?? "",
    admissionDate: toDateInput(student.admissionDate),
    parentName: fullName(primary),
    parentEmail: primary?.email ?? "",
    parentPhone: primary?.phone ?? "",
    relationship: primary?.relationship ?? "",
    occupation: primary?.occupation ?? "",
    parent2Name: fullName(secondary),
    parent2Email: secondary?.email ?? "",
    parent2Phone: secondary?.phone ?? "",
    parent2Relationship: secondary?.relationship ?? "",
    parent2Occupation: secondary?.occupation ?? "",
  });
  const [showParent2, setShowParent2] = useState(!!secondary);

  const [grades, setGrades] = useState<Grade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // Photo state
  const fileRef = useRef<HTMLInputElement>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(
    student.photoUrl ?? null,
  );
  const [removePhoto, setRemovePhoto] = useState(false);

  useEffect(() => {
    Promise.all([
      api
        .get<Grade[]>("/grades")
        .then((res) => setGrades(Array.isArray(res.data) ? res.data : []))
        .catch(() => {}),
      api
        .get<Section[]>("/sections")
        .then((res) => setSections(Array.isArray(res.data) ? res.data : []))
        .catch(() => {}),
    ]);
  }, []);

  const filteredSections = useMemo(
    () =>
      form.gradeId ? sections.filter((s) => s.gradeId === form.gradeId) : [],
    [sections, form.gradeId],
  );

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
    if (!form.gradeId || !form.sectionId) {
      setError("Grade and section are required.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const fd = new FormData();
      const append = (k: string, v: string) => {
        if (v !== undefined && v !== null) fd.append(k, v);
      };
      append("firstName", form.firstName.trim());
      append("lastName", form.lastName.trim());
      append("email", form.email.trim());
      append("phone", form.phone.trim());
      if (form.dateOfBirth) append("dateOfBirth", form.dateOfBirth);
      append("gender", form.gender);
      append("program", form.program);
      append("nationality", form.nationality.trim());
      append("address", form.address.trim());
      append("gradeId", form.gradeId);
      append("sectionId", form.sectionId);
      if (form.admissionDate) append("admissionDate", form.admissionDate);

      if (
        form.parentName.trim() &&
        form.parentEmail.trim() &&
        form.parentPhone.trim()
      ) {
        append("parentName", form.parentName.trim());
        append("parentEmail", form.parentEmail.trim());
        append("parentPhone", form.parentPhone.trim());
        append("relationship", form.relationship.trim());
        append("occupation", form.occupation.trim());
      }

      if (
        showParent2 &&
        form.parent2Name.trim() &&
        form.parent2Email.trim() &&
        form.parent2Phone.trim()
      ) {
        append("parent2Name", form.parent2Name.trim());
        append("parent2Email", form.parent2Email.trim());
        append("parent2Phone", form.parent2Phone.trim());
        append("parent2Relationship", form.parent2Relationship.trim());
        append("parent2Occupation", form.parent2Occupation.trim());
      } else if (!showParent2 && secondary) {
        // Explicitly cleared the secondary parent.
        fd.append("parent2Email", "");
      }

      if (photoFile) fd.append("photo", photoFile);
      else if (removePhoto) fd.append("removePhoto", "true");

      const updated = await updateStudent(student.id, fd);
      setDone(true);
      setTimeout(() => {
        onSuccess(updated);
        onClose();
      }, 900);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update student.",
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
            Edit Student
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
                      alt="Student"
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
                  <label className={labelCls}>Date of Birth</label>
                  <input
                    type="date"
                    className={inputCls}
                    value={form.dateOfBirth}
                    onChange={(e) => set("dateOfBirth", e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                <div>
                  <label className={labelCls}>Program</label>
                  <select
                    className={selectCls}
                    value={form.program}
                    onChange={(e) => set("program", e.target.value)}
                  >
                    <option value="">—</option>
                    <option value="BOARDING">Boarding</option>
                    <option value="DAY">Day</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={labelCls}>Nationality</label>
                <input
                  className={inputCls}
                  value={form.nationality}
                  onChange={(e) => set("nationality", e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Address</label>
                <input
                  className={inputCls}
                  value={form.address}
                  onChange={(e) => set("address", e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>
                    Grade <span className="text-rose-400">*</span>
                  </label>
                  <select
                    className={selectCls}
                    value={form.gradeId}
                    onChange={(e) => {
                      set("gradeId", e.target.value);
                      set("sectionId", "");
                    }}
                  >
                    <option value="">Select grade</option>
                    {grades.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>
                    Section <span className="text-rose-400">*</span>
                  </label>
                  <select
                    className={selectCls}
                    value={form.sectionId}
                    onChange={(e) => set("sectionId", e.target.value)}
                    disabled={!form.gradeId}
                  >
                    <option value="">Select section</option>
                    {filteredSections.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={labelCls}>Admission Date</label>
                <input
                  type="date"
                  className={inputCls}
                  value={form.admissionDate}
                  onChange={(e) => set("admissionDate", e.target.value)}
                />
              </div>

              {/* Parent 1 */}
              <div className="pt-2 border-t border-zinc-200">
                <h3 className="body-font text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-3">
                  Parent / Guardian 1
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className={labelCls}>Name</label>
                    <input
                      className={inputCls}
                      value={form.parentName}
                      onChange={(e) => set("parentName", e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Email</label>
                      <input
                        className={inputCls}
                        value={form.parentEmail}
                        onChange={(e) => set("parentEmail", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Phone</label>
                      <input
                        className={inputCls}
                        value={form.parentPhone}
                        onChange={(e) => set("parentPhone", e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Relationship</label>
                      <input
                        className={inputCls}
                        value={form.relationship}
                        onChange={(e) => set("relationship", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Occupation</label>
                      <input
                        className={inputCls}
                        value={form.occupation}
                        onChange={(e) => set("occupation", e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Parent 2 */}
              <div className="pt-2 border-t border-zinc-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="body-font text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                    Parent / Guardian 2
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowParent2((v) => !v)}
                    className="body-font text-xs font-medium text-[#406AAF] hover:underline"
                  >
                    {showParent2 ? "Remove" : "+ Add second parent"}
                  </button>
                </div>
                {showParent2 && (
                  <div className="space-y-3">
                    <div>
                      <label className={labelCls}>Name</label>
                      <input
                        className={inputCls}
                        value={form.parent2Name}
                        onChange={(e) => set("parent2Name", e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelCls}>Email</label>
                        <input
                          className={inputCls}
                          value={form.parent2Email}
                          onChange={(e) => set("parent2Email", e.target.value)}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Phone</label>
                        <input
                          className={inputCls}
                          value={form.parent2Phone}
                          onChange={(e) => set("parent2Phone", e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelCls}>Relationship</label>
                        <input
                          className={inputCls}
                          value={form.parent2Relationship}
                          onChange={(e) =>
                            set("parent2Relationship", e.target.value)
                          }
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Occupation</label>
                        <input
                          className={inputCls}
                          value={form.parent2Occupation}
                          onChange={(e) =>
                            set("parent2Occupation", e.target.value)
                          }
                        />
                      </div>
                    </div>
                  </div>
                )}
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

function BulkEditStudentDrawer({
  ids,
  onClose,
  onSuccess,
}: {
  ids: string[];
  onClose: () => void;
  onSuccess: (updated: unknown) => void;
}) {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [gradeId, setGradeId] = useState(KEEP);
  const [sectionId, setSectionId] = useState(KEEP);
  const [gender, setGender] = useState(KEEP);
  const [admissionDate, setAdmissionDate] = useState("");

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    Promise.all([
      api
        .get<Grade[]>("/grades")
        .then((res) => setGrades(Array.isArray(res.data) ? res.data : []))
        .catch(() => {}),
      api
        .get<Section[]>("/sections")
        .then((res) => setSections(Array.isArray(res.data) ? res.data : []))
        .catch(() => {}),
    ]);
  }, []);

  const filteredSections = useMemo(
    () =>
      gradeId !== KEEP ? sections.filter((s) => s.gradeId === gradeId) : [],
    [sections, gradeId],
  );

  const payload = useMemo(() => {
    const p: Record<string, string> = {};
    if (gradeId !== KEEP) p.gradeId = gradeId;
    if (sectionId !== KEEP) p.sectionId = sectionId;
    if (gender !== KEEP) p.gender = gender;
    if (admissionDate) p.admissionDate = admissionDate;
    return p;
  }, [gradeId, sectionId, gender, admissionDate]);

  const nothingToDo = Object.keys(payload).length === 0;

  async function apply() {
    if (nothingToDo) {
      setError("Pick at least one field to change.");
      return;
    }
    if (payload.gradeId && !payload.sectionId) {
      setError("Choose a section for the new grade.");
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
        await updateStudent(ids[i], fd);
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
            Edit {ids.length} student{ids.length === 1 ? "" : "s"}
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
              {ids.length} student{ids.length === 1 ? "" : "s"} changed.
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
                <label className={labelCls}>Grade</label>
                <select
                  className={selectCls}
                  value={gradeId}
                  onChange={(e) => {
                    setGradeId(e.target.value);
                    setSectionId(KEEP);
                  }}
                >
                  <option value={KEEP}>Leave unchanged</option>
                  {grades.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              {gradeId !== KEEP && (
                <div>
                  <label className={labelCls}>Section</label>
                  <select
                    className={selectCls}
                    value={sectionId}
                    onChange={(e) => setSectionId(e.target.value)}
                  >
                    <option value={KEEP}>Select section</option>
                    {filteredSections.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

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
                <label className={labelCls}>Admission Date</label>
                <input
                  type="date"
                  className={inputCls}
                  value={admissionDate}
                  onChange={(e) => setAdmissionDate(e.target.value)}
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
