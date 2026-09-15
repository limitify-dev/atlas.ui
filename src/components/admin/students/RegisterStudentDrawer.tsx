"use client";

import { useState, useEffect, useRef } from "react";
import { api } from "@/lib/api";
import { CheckCircle2, Send, Trash2, UserRound, X } from "lucide-react";

interface RegisterForm {
  firstName: string;
  lastName: string;
  email: string;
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

interface Grade {
  id: string;
  name: string;
}

interface Section {
  id: string;
  name: string;
  gradeId: string;
}

export default function RegisterStudentDrawer({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [form, setForm] = useState<RegisterForm>({
    firstName: "",
    lastName: "",
    email: "",
    dateOfBirth: "",
    gender: "MALE",
    program: "",
    nationality: "",
    address: "",
    gradeId: "",
    sectionId: "",
    admissionDate: new Date().toISOString().split("T")[0],
    parentName: "",
    parentEmail: "",
    parentPhone: "",
    relationship: "",
    occupation: "",
    parent2Name: "",
    parent2Email: "",
    parent2Phone: "",
    parent2Relationship: "",
    parent2Occupation: "",
  });
  const [showParent2, setShowParent2] = useState(false);

  const [grades, setGrades] = useState<Grade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [isLoadingGrades, setIsLoadingGrades] = useState(true);
  const [emailEdited, setEmailEdited] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  function onPickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    e.target.value = "";
  }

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
    ]).finally(() => setIsLoadingGrades(false));
  }, []);

  const filteredSections = form.gradeId
    ? sections.filter((s) => s.gradeId === form.gradeId)
    : [];

  function buildEmail(first: string, last: string) {
    const f = first.trim().toLowerCase().replace(/\s+/g, "");
    const l = last.trim().toLowerCase().replace(/\s+/g, "");
    if (!f && !l) return "";
    return f && l ? `${f}.${l}` : f || l;
  }

  function set(field: keyof RegisterForm, value: string) {
    setForm((f) => {
      const updated = { ...f, [field]: value };
      if ((field === "firstName" || field === "lastName") && !emailEdited) {
        updated.email = buildEmail(
          field === "firstName" ? value : f.firstName,
          field === "lastName" ? value : f.lastName,
        );
      }
      return updated;
    });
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
    if (!form.dateOfBirth) {
      setError("Date of birth is required.");
      return;
    }
    if (!form.gradeId) {
      setError("Grade is required.");
      return;
    }
    if (!form.sectionId) {
      setError("Section is required.");
      return;
    }
    // Parent details are optional at registration — link a parent later from
    // the student's profile. If any parent-1 field is filled, all are needed.
    const p1Filled = [
      form.parentName,
      form.parentEmail,
      form.parentPhone,
    ].filter((v) => v.trim()).length;
    if (p1Filled > 0 && p1Filled < 3) {
      setError(
        "Enter the parent’s name, email and phone — or leave all three blank.",
      );
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const fd = new FormData();
      const put = (k: string, v: string) => {
        if (v) fd.append(k, v);
      };
      put("firstName", form.firstName.trim());
      put("lastName", form.lastName.trim());
      put("email", form.email.trim());
      put("dateOfBirth", form.dateOfBirth);
      put("gender", form.gender);
      put("program", form.program);
      put("nationality", form.nationality.trim());
      put("address", form.address.trim());
      put("gradeId", form.gradeId);
      put("sectionId", form.sectionId);
      put("admissionDate", form.admissionDate);
      if (
        form.parentName.trim() &&
        form.parentEmail.trim() &&
        form.parentPhone.trim()
      ) {
        put("parentName", form.parentName.trim());
        put("parentEmail", form.parentEmail.trim());
        put("parentPhone", form.parentPhone.trim());
        put("relationship", form.relationship.trim());
        put("occupation", form.occupation.trim());
      }
      if (
        showParent2 &&
        form.parent2Name.trim() &&
        form.parent2Email.trim() &&
        form.parent2Phone.trim()
      ) {
        put("parent2Name", form.parent2Name.trim());
        put("parent2Email", form.parent2Email.trim());
        put("parent2Phone", form.parent2Phone.trim());
        put("parent2Relationship", form.parent2Relationship.trim());
        put("parent2Occupation", form.parent2Occupation.trim());
      }
      if (photoFile) fd.append("photo", photoFile);

      await api.post("/students", fd);
      setDone(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1400);
    } catch (e: any) {
      setError(e?.message ?? "Failed to register student.");
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    "w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 body-font text-sm text-[#1A1020] outline-none focus:border-[#406AAF] focus:bg-white transition-colors";
  const labelCls = "block body-font text-xs font-medium text-zinc-500 mb-1";
  const selectCls =
    "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-sm text-zinc-600 outline-none cursor-pointer focus:border-[#406AAF]";

  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl z-50 flex flex-col overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 sticky top-0 bg-white">
          <h2 className="atlas-font text-base font-black text-[#1A1020] tracking-tight">
            Register Student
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
              Student registered!
            </p>
            <p className="body-font text-sm text-zinc-400">
              {form.firstName} {form.lastName} has been added to the system.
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
                      onClick={() => {
                        setPhotoFile(null);
                        setPhotoPreview(null);
                      }}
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

              {/* Name row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>
                    First Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    className={inputCls}
                    placeholder="John"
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
                    placeholder="Doe"
                    value={form.lastName}
                    onChange={(e) => set("lastName", e.target.value)}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className={labelCls}>
                  Email <span className="text-rose-400">*</span>
                </label>
                <input
                  className={inputCls}
                  placeholder="Auto-generated from name"
                  value={form.email}
                  onChange={(e) => {
                    setEmailEdited(true);
                    set("email", e.target.value);
                  }}
                />
              </div>

              {/* DOB */}
              <div>
                <label className={labelCls}>
                  Date of Birth <span className="text-rose-400">*</span>
                </label>
                <input
                  type="date"
                  className={inputCls}
                  value={form.dateOfBirth}
                  onChange={(e) => set("dateOfBirth", e.target.value)}
                />
              </div>

              {/* Gender & Program */}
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

              {/* Nationality & Address */}
              <div>
                <label className={labelCls}>Nationality</label>
                <input
                  className={inputCls}
                  placeholder="Rwandan"
                  value={form.nationality}
                  onChange={(e) => set("nationality", e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Address</label>
                <input
                  className={inputCls}
                  placeholder="123 Main St"
                  value={form.address}
                  onChange={(e) => set("address", e.target.value)}
                />
              </div>

              {/* Grade & Section */}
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
                    disabled={isLoadingGrades}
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

              {/* Admission Date */}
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
                <h3 className="body-font text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-1">
                  Parent / Guardian 1
                </h3>
                <p className="body-font text-[11px] text-zinc-400 mb-3">
                  Optional — you can link a parent later from the student’s
                  profile. Fill all three fields, or leave them blank.
                </p>
                <div className="space-y-3">
                  <div>
                    <label className={labelCls}>Name</label>
                    <input
                      className={inputCls}
                      placeholder="Jane Doe"
                      value={form.parentName}
                      onChange={(e) => set("parentName", e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Email</label>
                      <input
                        className={inputCls}
                        placeholder="jane@example.com"
                        value={form.parentEmail}
                        onChange={(e) => set("parentEmail", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Phone</label>
                      <input
                        className={inputCls}
                        placeholder="+250 788 000 000"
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
                        placeholder="Mother"
                        value={form.relationship}
                        onChange={(e) => set("relationship", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Occupation</label>
                      <input
                        className={inputCls}
                        placeholder="Engineer"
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
                        placeholder="John Doe"
                        value={form.parent2Name}
                        onChange={(e) => set("parent2Name", e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelCls}>Email</label>
                        <input
                          className={inputCls}
                          placeholder="john@example.com"
                          value={form.parent2Email}
                          onChange={(e) => set("parent2Email", e.target.value)}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Phone</label>
                        <input
                          className={inputCls}
                          placeholder="+250 788 000 000"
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
                          placeholder="Father"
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
                          placeholder="Doctor"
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

            {/* Footer */}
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
                className="flex-1 inline-flex items-center justify-center gap-1.5 body-font text-sm font-semibold text-white bg-[#427AB5] hover:opacity-90 rounded-lg py-2 transition-opacity disabled:opacity-50"
              >
                <Send size={13} />
                {saving ? "Registering…" : "Register"}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
