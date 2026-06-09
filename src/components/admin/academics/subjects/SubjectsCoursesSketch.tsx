"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import {
  FileSpreadsheet,
  Plus,
  RefreshCcw,
  Save,
  WandSparkles,
} from "lucide-react";
import SketchCard from "@/components/admin/common/SketchCard";
import AcademicsActionButton from "@/components/admin/academics/shared/AcademicsActionButton";
import AcademicsSectionHeader from "@/components/admin/academics/shared/AcademicsSectionHeader";
import AcademicsStatusBadge from "@/components/admin/academics/shared/AcademicsStatusBadge";

type BuilderTab = "courses" | "classes" | "offerings";
type MaterialStatus = "Pending" | "Prepared" | "Dispatched";
type CourseLevelBand = "Primary" | "O-Level" | "A-Level" | "Cross-Level";
type SchoolCategory = "Primary" | "Secondary";
type SecondaryLevel = "Ordinary Level" | "Advanced Level";
type ClassStage = "Primary" | SecondaryLevel;
type ClassModel = "General" | "Foundation" | "Combination";

type Course = {
  code: string;
  name: string;
  levelBand: CourseLevelBand;
  department: string;
  isCore: boolean;
  pathwayTags: string;
  defaultPeriods: number;
  materialCategory: string;
  source: "Manual" | "Excel";
};

type ClassStream = {
  id: string;
  category: SchoolCategory;
  stage: ClassStage;
  className: string;
  stream: string;
  model: ClassModel;
  combination?: string;
  courseCodes: string[];
};

type TermOffering = {
  id: string;
  term: string;
  classLevel: string;
  appliesTo: number;
  courseCode: string;
  periodsPerWeek: number;
  materialStatus: MaterialStatus;
  dispatchDate: string;
  notes: string;
};

type SubjectsCoursesSketchProps = {
  initialTab?: BuilderTab;
  lockedTab?: BuilderTab;
  title?: string;
  subtitle?: string;
  breadcrumbs?: string[];
};

const termOptions = ["Term 1, 2026", "Term 2, 2026", "Term 3, 2026"];

function getClassLevel(className: string) {
  return className.split(" ").slice(0, 2).join(" ");
}

function nextCourseCode(courses: Course[]) {
  return `CRS-${String(courses.length + 1).padStart(3, "0")}`;
}

function nextClassCode(classStreams: ClassStream[]) {
  return `CLS-${String(classStreams.length + 1).padStart(3, "0")}`;
}

export default function SubjectsCoursesSketch({
  initialTab = "courses",
  lockedTab,
  title,
  subtitle,
  breadcrumbs,
}: SubjectsCoursesSketchProps) {
  const [activeTab, setActiveTab] = useState<BuilderTab>(lockedTab ?? initialTab);
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoadingCourses, setIsLoadingCourses] = useState(true);
  const [classStreams, setClassStreams] = useState<ClassStream[]>([]);
  const [offerings, setOfferings] = useState<TermOffering[]>([]);
  const [selectedTerm, setSelectedTerm] = useState(termOptions[1]);

  // Load subjects from API (maps to Courses in the UI)
  useEffect(() => {
    setIsLoadingCourses(true);
    api.get<any[]>('/subjects')
      .then((res) => {
        const items: any[] = Array.isArray(res.data) ? res.data : [];
        setCourses(items.map((s) => ({
          code: s.code || s.id.slice(0, 8).toUpperCase(),
          name: s.name,
          levelBand: (s.grade?.name ? "Cross-Level" : "Cross-Level") as CourseLevelBand,
          department: s.department || "General",
          isCore: s.isCore ?? true,
          pathwayTags: s.pathwayTags || "General",
          defaultPeriods: s.periodsPerWeek || 4,
          materialCategory: s.materialCategory || "Core Textbook",
          source: "Manual" as const,
        })));
        // Load academics courses (broader)
        return api.get<any[]>('/academics/courses');
      })
      .then((res) => {
        const items: any[] = Array.isArray(res.data) ? res.data : [];
        if (items.length > 0) {
          setCourses((prev) => {
            const names = new Set(prev.map((c) => c.name));
            const extra = items
              .filter((c) => !names.has(c.name || c.title))
              .map((c) => ({
                code: c.code || c.id.slice(0, 8).toUpperCase(),
                name: c.name || c.title,
                levelBand: "Cross-Level" as CourseLevelBand,
                department: c.department || "General",
                isCore: c.isCore ?? false,
                pathwayTags: c.pathwayTags || "General",
                defaultPeriods: c.periodsPerWeek || 4,
                materialCategory: "Core Textbook",
                source: "Manual" as const,
              }));
            return [...prev, ...extra];
          });
        }
      })
      .catch(() => {})
      .finally(() => setIsLoadingCourses(false));
  }, []);

  const [showCourseForm, setShowCourseForm] = useState(false);
  const [newCourseName, setNewCourseName] = useState("");
  const [newCourseLevelBand, setNewCourseLevelBand] =
    useState<CourseLevelBand>("Cross-Level");
  const [newCourseDepartment, setNewCourseDepartment] = useState("Sciences");
  const [newCoursePathwayTags, setNewCoursePathwayTags] = useState("General");
  const [newCourseDefaultPeriods, setNewCourseDefaultPeriods] = useState(4);
  const [newCourseMaterialCategory, setNewCourseMaterialCategory] =
    useState("Core Textbook");
  const [newCourseCore, setNewCourseCore] = useState(true);

  const [showClassForm, setShowClassForm] = useState(false);
  const [newClassCategory, setNewClassCategory] =
    useState<SchoolCategory>("Primary");
  const [newClassStage, setNewClassStage] = useState<ClassStage>("Primary");
  const [newClassName, setNewClassName] = useState("");
  const [newClassCombination, setNewClassCombination] = useState("");

  const [selectedClassId, setSelectedClassId] = useState(
    classStreams[0]?.id ?? "",
  );
  const [selectedOfferingLevel, setSelectedOfferingLevel] = useState("");
  const selectedClass =
    classStreams.find((cls) => cls.id === selectedClassId) ?? null;

  const coursesByCode = useMemo(
    () => Object.fromEntries(courses.map((course) => [course.code, course])),
    [courses],
  );
  const classLevels = useMemo(
    () =>
      Array.from(
        new Set(classStreams.map((stream) => getClassLevel(stream.className))),
      ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    [classStreams],
  );

  const effectiveCourseCodesForClass = (stream: ClassStream) => {
    if (stream.stage === "Ordinary Level" && stream.model === "Foundation") {
      return courses
        .filter(
          (course) =>
            course.levelBand === "O-Level" ||
            course.levelBand === "Cross-Level",
        )
        .map((course) => course.code);
    }
    return stream.courseCodes;
  };

  const totals = {
    totalCourses: courses.length,
    importedCourses: courses.filter((c) => c.source === "Excel").length,
    manualCourses: courses.filter((c) => c.source === "Manual").length,
    classStreams: classStreams.length,
  };

  const addManualCourse = () => {
    if (!newCourseName.trim()) return;

    const course: Course = {
      code: nextCourseCode(courses),
      name: newCourseName.trim(),
      levelBand: newCourseLevelBand,
      department: newCourseDepartment,
      isCore: newCourseCore,
      pathwayTags: newCoursePathwayTags.trim() || "General",
      defaultPeriods: newCourseDefaultPeriods,
      materialCategory: newCourseMaterialCategory,
      source: "Manual",
    };

    setCourses((prev) => [...prev, course]);
    setNewCourseName("");
    setNewCoursePathwayTags("General");
    setNewCourseDefaultPeriods(4);
    setNewCourseMaterialCategory("Core Textbook");
    setShowCourseForm(false);
  };

  const addManualClass = () => {
    if (!newClassName.trim()) return;

    const finalStage: ClassStage =
      newClassCategory === "Primary" ? "Primary" : newClassStage;
    const model: ClassModel =
      finalStage === "Ordinary Level"
        ? "Foundation"
        : finalStage === "Advanced Level"
          ? "Combination"
          : "General";

    const classItem: ClassStream = {
      id: nextClassCode(classStreams),
      category: newClassCategory,
      stage: finalStage,
      className: newClassName.trim(),
      stream:
        finalStage === "Advanced Level"
          ? newClassCombination.trim() || "General"
          : "",
      model,
      combination:
        finalStage === "Advanced Level"
          ? newClassCombination.trim() || "General"
          : undefined,
      courseCodes: [],
    };

    setClassStreams((prev) => [...prev, classItem]);
    setSelectedClassId(classItem.id);
    setNewClassName("");
    setNewClassCombination("");
    setShowClassForm(false);
  };

  const simulateExcelImport = () => {
    const imported: Course[] = [
      {
        code: nextCourseCode(courses),
        name: "Chemistry",
        levelBand: "A-Level",
        department: "Sciences",
        isCore: true,
        pathwayTags: "PCM",
        defaultPeriods: 4,
        materialCategory: "Lab + Textbook",
        source: "Excel",
      },
      {
        code: `CRS-2026-${String(courses.length + 2).padStart(3, "0")}`,
        name: "Social Studies",
        levelBand: "Primary",
        department: "Humanities",
        isCore: true,
        pathwayTags: "General",
        defaultPeriods: 3,
        materialCategory: "Workbook",
        source: "Excel",
      },
    ];

    setCourses((prev) => [...prev, ...imported]);
  };

  const toggleCourseForSelectedClass = (courseCode: string) => {
    if (!selectedClass) return;
    if (
      selectedClass.stage === "Ordinary Level" &&
      selectedClass.model === "Foundation"
    )
      return;

    setClassStreams((prev) =>
      prev.map((stream) => {
        if (stream.id !== selectedClass.id) return stream;
        const exists = stream.courseCodes.includes(courseCode);
        return {
          ...stream,
          courseCodes: exists
            ? stream.courseCodes.filter((code) => code !== courseCode)
            : [...stream.courseCodes, courseCode],
        };
      }),
    );
  };

  const generateOfferingsFromClassBuilder = () => {
    const grouped = classStreams.reduce<Record<string, ClassStream[]>>(
      (acc, stream) => {
        const level = getClassLevel(stream.className);
        if (!acc[level]) acc[level] = [];
        acc[level].push(stream);
        return acc;
      },
      {},
    );

    const generated: TermOffering[] = Object.entries(grouped).flatMap(
      ([level, levelStreams]) => {
        const mergedCourseCodes = Array.from(
          new Set(
            levelStreams.flatMap((stream) =>
              effectiveCourseCodesForClass(stream),
            ),
          ),
        );

        return mergedCourseCodes.map((courseCode, idx) => {
          const course = coursesByCode[courseCode];
          return {
            id: `${level}-${courseCode}-${idx}`,
            term: selectedTerm,
            classLevel: level,
            appliesTo: levelStreams.length,
            courseCode,
            periodsPerWeek: course?.defaultPeriods ?? 3,
            materialStatus: "Pending",
            dispatchDate: "",
            notes: "",
          };
        });
      },
    );
    setOfferings(generated);
    const generatedLevels = Object.keys(grouped).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true }),
    );
    setSelectedOfferingLevel((prev) =>
      prev && generatedLevels.includes(prev)
        ? prev
        : (generatedLevels[0] ?? ""),
    );
    if (!lockedTab) {
      setActiveTab("offerings");
    }
  };

  const updateOffering = (
    id: string,
    key: keyof TermOffering,
    value: string | number,
  ) => {
    setOfferings((prev) =>
      prev.map((offering) =>
        offering.id === id ? { ...offering, [key]: value } : offering,
      ),
    );
  };
  const activeOfferingLevel = selectedOfferingLevel || classLevels[0] || "";
  const offeringsForActiveLevel = offerings.filter(
    (offering) => offering.classLevel === activeOfferingLevel,
  );

  const tabItems = [
    { id: "courses" as const, label: "Course Registry" },
    { id: "classes" as const, label: "Class Builder" },
    { id: "offerings" as const, label: "Term Offering Builder" },
  ];
  const visibleTabItems = lockedTab
    ? tabItems.filter((item) => item.id === lockedTab)
    : tabItems;

  return (
    <div className="space-y-5">
      <AcademicsSectionHeader
        title={title ?? "Subjects & Courses"}
        subtitle={
          subtitle ??
          "Import or create courses, build class-stream mappings, and generate term offerings for dispatch planning."
        }
        breadcrumbs={breadcrumbs ?? ["Academics", "Subjects & Courses"]}
        actions={
          <>
            <AcademicsActionButton icon={FileSpreadsheet}>
              Excel Template
            </AcademicsActionButton>
            <AcademicsActionButton icon={WandSparkles} tone="dark">
              Validate Alignment
            </AcademicsActionButton>
          </>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Total Courses</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
            {totals.totalCourses}
          </p>
        </SketchCard>
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Imported (Excel)</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
            {totals.importedCourses}
          </p>
        </SketchCard>
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Manual Courses</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
            {totals.manualCourses}
          </p>
        </SketchCard>
        <SketchCard className="rounded-xl bg-white p-4">
          <p className="body-font text-xs text-zinc-400">Class Streams</p>
          <p className="atlas-font mt-1 text-2xl font-black text-[#1A1020]">
            {totals.classStreams}
          </p>
        </SketchCard>
      </section>

      {visibleTabItems.length > 1 ? (
        <nav className="flex flex-wrap gap-2 rounded-xl bg-[#F8FAFD] p-2">
          {visibleTabItems.map((item) => (
            <button
              key={item.id}
              disabled={Boolean(lockedTab)}
              onClick={() => setActiveTab(item.id as BuilderTab)}
              className={`rounded-lg px-3 py-2 body-font text-xs font-semibold ${
                activeTab === item.id
                  ? "bg-white text-[#1A1020]"
                  : "bg-zinc-100 text-zinc-600"
              } ${lockedTab ? "cursor-default" : ""}`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      ) : null}

      {activeTab === "courses" ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="body-font text-xs text-zinc-500">
              `course_code` is auto-generated by the system.
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={simulateExcelImport}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600"
              >
                <FileSpreadsheet size={13} />
                Import from Excel
              </button>
              <button
                onClick={() => setShowCourseForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white"
              >
                <Plus size={13} />
                Add Course Manually
              </button>
            </div>
          </div>

          {showCourseForm ? (
            <SketchCard className="rounded-xl bg-white p-4">
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  value={newCourseName}
                  onChange={(e) => setNewCourseName(e.target.value)}
                  placeholder="Course name"
                  className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                />
                <input
                  value={nextCourseCode(courses)}
                  readOnly
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 body-font text-xs text-zinc-500"
                />
                <select
                  value={newCourseLevelBand}
                  onChange={(e) =>
                    setNewCourseLevelBand(e.target.value as CourseLevelBand)
                  }
                  className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                >
                  <option>Primary</option>
                  <option>O-Level</option>
                  <option>A-Level</option>
                  <option>Cross-Level</option>
                </select>
                <select
                  value={newCourseDepartment}
                  onChange={(e) => setNewCourseDepartment(e.target.value)}
                  className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                >
                  <option>Sciences</option>
                  <option>Languages</option>
                  <option>Humanities</option>
                  <option>Arts</option>
                  <option>Business</option>
                </select>
                <input
                  value={newCoursePathwayTags}
                  onChange={(e) => setNewCoursePathwayTags(e.target.value)}
                  placeholder="Pathway tags"
                  className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                />
                <input
                  type="number"
                  min={1}
                  value={newCourseDefaultPeriods}
                  onChange={(e) =>
                    setNewCourseDefaultPeriods(Number(e.target.value))
                  }
                  placeholder="Default periods/week"
                  className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                />
                <input
                  value={newCourseMaterialCategory}
                  onChange={(e) => setNewCourseMaterialCategory(e.target.value)}
                  placeholder="Material category"
                  className="rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs outline-none focus:border-[#427AB5]"
                />
                <label className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 body-font text-xs text-zinc-600">
                  <input
                    type="checkbox"
                    checked={newCourseCore}
                    onChange={(e) => setNewCourseCore(e.target.checked)}
                    className="h-4 w-4 accent-[#406AAF]"
                  />
                  Core course
                </label>
              </div>
              <div className="mt-3 flex justify-end">
                <button
                  onClick={addManualCourse}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white"
                >
                  <Save size={12} />
                  Save Course
                </button>
              </div>
            </SketchCard>
          ) : null}

          <SketchCard className="rounded-xl bg-white p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-220 body-font text-xs">
                <thead>
                  <tr className="text-left text-zinc-400">
                    {[
                      "Course Code",
                      "Course",
                      "Level Band",
                      "Department",
                      "Type",
                      "Pathways",
                      "Periods",
                      "Source",
                    ].map((head) => (
                      <th key={head} className="px-4 py-3 font-medium">
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {isLoadingCourses && (
                    <tr><td colSpan={8} className="py-8 text-center body-font text-sm text-zinc-400">Loading subjects…</td></tr>
                  )}
                  {!isLoadingCourses && courses.length === 0 && (
                    <tr><td colSpan={8} className="py-8 text-center body-font text-sm text-zinc-400">No subjects found.</td></tr>
                  )}
                  {courses.map((course) => (
                    <tr
                      key={course.code}
                      className="border-t border-zinc-100 text-[#1A1020]"
                    >
                      <td className="px-4 py-3 font-semibold">{course.code}</td>
                      <td className="px-4 py-3">{course.name}</td>
                      <td className="px-4 py-3 text-zinc-500">
                        {course.levelBand}
                      </td>
                      <td className="px-4 py-3 text-zinc-500">
                        {course.department}
                      </td>
                      <td className="px-4 py-3">
                        <AcademicsStatusBadge
                          tone={course.isCore ? "primary" : "neutral"}
                        >
                          {course.isCore ? "Core" : "Elective"}
                        </AcademicsStatusBadge>
                      </td>
                      <td className="px-4 py-3 text-zinc-500">
                        {course.pathwayTags}
                      </td>
                      <td className="px-4 py-3 text-zinc-500">
                        {course.defaultPeriods}
                      </td>
                      <td className="px-4 py-3">
                        <AcademicsStatusBadge
                          tone={
                            course.source === "Excel" ? "success" : "neutral"
                          }
                        >
                          {course.source}
                        </AcademicsStatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SketchCard>
        </section>
      ) : null}

      {activeTab === "classes" ? (
        <section className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)]">
          <SketchCard className="rounded-xl bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="atlas-font text-sm font-black text-[#1A1020]">
                  Class Builder
                </h3>
                <p className="body-font mt-1 text-xs text-zinc-500">
                  Manually set Primary and Secondary classes, then align
                  courses.
                </p>
              </div>
              <button
                onClick={() => setShowClassForm((v) => !v)}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-1 body-font text-[11px] font-semibold text-zinc-700"
              >
                <Plus size={12} />
                Add
              </button>
            </div>

            {showClassForm ? (
              <div className="mt-3 space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                <select
                  value={newClassCategory}
                  onChange={(e) => {
                    const value = e.target.value as SchoolCategory;
                    setNewClassCategory(value);
                    if (value === "Primary") {
                      setNewClassStage("Primary");
                      setNewClassCombination("");
                    } else {
                      setNewClassStage("Ordinary Level");
                      setNewClassCombination("");
                    }
                  }}
                  className="w-full rounded-md border border-zinc-200 bg-white px-2 py-1.5 body-font text-xs"
                >
                  <option>Primary</option>
                  <option>Secondary</option>
                </select>

                {newClassCategory === "Secondary" ? (
                  <select
                    value={newClassStage}
                    onChange={(e) => {
                      const value = e.target.value as ClassStage;
                      setNewClassStage(value);
                      setNewClassCombination("");
                    }}
                    className="w-full rounded-md border border-zinc-200 bg-white px-2 py-1.5 body-font text-xs"
                  >
                    <option>Ordinary Level</option>
                    <option>Advanced Level</option>
                  </select>
                ) : null}

                <input
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="Class name (e.g. S2 Blue, S5 MPC A)"
                  className="w-full rounded-md border border-zinc-200 bg-white px-2 py-1.5 body-font text-xs"
                />
                {newClassCategory === "Secondary" &&
                newClassStage === "Advanced Level" ? (
                  <input
                    value={newClassCombination}
                    onChange={(e) => setNewClassCombination(e.target.value)}
                    placeholder="Stream/Combination (e.g. MPC, MCE, PCB)"
                    className="w-full rounded-md border border-zinc-200 bg-white px-2 py-1.5 body-font text-xs"
                  />
                ) : null}

                <button
                  onClick={addManualClass}
                  className="inline-flex w-full items-center justify-center gap-1 rounded-md bg-[#1A1020] px-2 py-1.5 body-font text-xs font-semibold text-white"
                >
                  <Save size={12} />
                  Save Class
                </button>
              </div>
            ) : null}

            <div className="mt-3 space-y-2">
              {classStreams.map((stream) => (
                <button
                  key={stream.id}
                  onClick={() => setSelectedClassId(stream.id)}
                  className={`w-full rounded-lg px-3 py-2 text-left body-font text-xs ${
                    selectedClassId === stream.id
                      ? "bg-[#EEF4FB] text-[#1A1020]"
                      : "bg-zinc-50 text-zinc-600"
                  }`}
                >
                  <p className="font-semibold">{stream.className}</p>
                  <p className="mt-0.5 text-zinc-500">
                    {stream.category} · {stream.stage}
                    {stream.stage === "Advanced Level" && stream.stream
                      ? ` · ${stream.stream}`
                      : ""}
                  </p>
                </button>
              ))}
            </div>
          </SketchCard>

          <SketchCard className="rounded-xl bg-white p-4">
            {selectedClass ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 pb-3">
                  <div>
                    <h3 className="atlas-font text-sm font-black text-[#1A1020]">
                      {selectedClass.className}
                    </h3>
                    <p className="body-font mt-1 text-xs text-zinc-500">
                      {selectedClass.category} · {selectedClass.stage}
                      {selectedClass.stage === "Advanced Level" &&
                      selectedClass.stream
                        ? ` · ${selectedClass.stream}`
                        : ""}
                    </p>
                  </div>
                  {selectedClass.combination ? (
                    <AcademicsStatusBadge tone="neutral">
                      {selectedClass.combination}
                    </AcademicsStatusBadge>
                  ) : null}
                </div>

                {selectedClass.stage === "Ordinary Level" ? (
                  <div className="mt-3 rounded-lg border border-[#DDE8F7] bg-[#F3F8FF] px-3 py-2 body-font text-xs text-[#2A4A73]">
                    Ordinary Level is set to <strong>Foundation</strong>: all
                    O-Level and Cross-Level courses are applied automatically.
                  </div>
                ) : null}

                <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {courses.map((course) => {
                    const linked = effectiveCourseCodesForClass(
                      selectedClass,
                    ).includes(course.code);
                    const locked = selectedClass.stage === "Ordinary Level";
                    return (
                      <label
                        key={course.code}
                        className={`rounded-lg border px-3 py-2 body-font text-xs ${
                          linked
                            ? "border-[#427AB5]/40 bg-[#EEF4FB]"
                            : "border-zinc-200 bg-white"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <input
                            type="checkbox"
                            checked={linked}
                            disabled={locked}
                            onChange={() =>
                              toggleCourseForSelectedClass(course.code)
                            }
                            className="mt-0.5 h-4 w-4 accent-[#406AAF] disabled:cursor-not-allowed"
                          />
                          <div>
                            <p className="font-semibold text-[#1A1020]">
                              {course.name}
                            </p>
                            <p className="text-zinc-500">
                              {course.code} · {course.levelBand}
                            </p>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    onClick={generateOfferingsFromClassBuilder}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1020] px-3 py-2 body-font text-xs font-semibold text-white"
                  >
                    <RefreshCcw size={12} />
                    Generate Term Offerings
                  </button>
                </div>
              </>
            ) : null}
          </SketchCard>
        </section>
      ) : null}

      {activeTab === "offerings" ? (
        <section className="space-y-4">
          <div className="rounded-xl bg-[#F8FAFD] p-3 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="body-font text-xs text-zinc-500">Term</span>
                <select
                  value={selectedTerm}
                  onChange={(e) => setSelectedTerm(e.target.value)}
                  className="rounded-md border border-zinc-200 bg-white px-2 py-1 body-font text-xs text-zinc-700"
                >
                  {termOptions.map((term) => (
                    <option key={term}>{term}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={generateOfferingsFromClassBuilder}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 body-font text-xs font-semibold text-zinc-600"
              >
                <RefreshCcw size={12} />
                Regenerate from Class Builder
              </button>
            </div>
          </div>

          <section className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
            <SketchCard className="rounded-xl bg-white p-4">
              <h3 className="atlas-font text-sm font-black text-[#1A1020]">
                Class Levels
              </h3>
              <p className="body-font mt-1 text-xs text-zinc-500">
                Select a class level to view dispatched courses and workload
                setup.
              </p>
              <div className="mt-3 space-y-2">
                {classLevels.map((level) => {
                  const levelCount = classStreams.filter(
                    (stream) => getClassLevel(stream.className) === level,
                  ).length;
                  return (
                    <button
                      key={level}
                      onClick={() => setSelectedOfferingLevel(level)}
                      className={`w-full rounded-lg px-3 py-2 text-left body-font text-xs ${
                        activeOfferingLevel === level
                          ? "bg-[#EEF4FB] text-[#1A1020]"
                          : "bg-zinc-50 text-zinc-600"
                      }`}
                    >
                      <p className="font-semibold">{level}</p>
                      <p className="mt-0.5 text-zinc-500">
                        {levelCount} class{levelCount === 1 ? "" : "es"}
                      </p>
                    </button>
                  );
                })}
                {classLevels.length === 0 ? (
                  <p className="rounded-lg bg-zinc-50 px-3 py-2 body-font text-xs text-zinc-500">
                    No classes available yet.
                  </p>
                ) : null}
              </div>
            </SketchCard>

            <SketchCard className="rounded-xl bg-white p-0">
              <div className="border-b border-zinc-100 px-4 py-3">
                <h3 className="atlas-font text-sm font-black text-[#1A1020]">
                  {activeOfferingLevel || "Class Level"} Course Dispatch Plan
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-220 body-font text-xs">
                  <thead>
                    <tr className="text-left text-zinc-400">
                      {[
                        "Course",
                        "Periods / Week",
                        "Material Status",
                        "Dispatch Date",
                        "Notes",
                      ].map((head) => (
                        <th key={head} className="px-4 py-3 font-medium">
                          {head}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {offeringsForActiveLevel.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-8 text-center text-zinc-400"
                        >
                          No term offerings for this class level yet. Generate
                          from Class Builder.
                        </td>
                      </tr>
                    ) : (
                      offeringsForActiveLevel.map((offering) => (
                        <tr
                          key={offering.id}
                          className="border-t border-zinc-100 text-[#1A1020]"
                        >
                          <td className="px-4 py-3 font-semibold">
                            {coursesByCode[offering.courseCode]?.name ??
                              offering.courseCode}
                            <p className="text-[11px] font-normal text-zinc-500">
                              {offering.courseCode} · Applies to{" "}
                              {offering.appliesTo} class
                              {offering.appliesTo === 1 ? "" : "es"}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              min={1}
                              value={offering.periodsPerWeek}
                              onChange={(e) =>
                                updateOffering(
                                  offering.id,
                                  "periodsPerWeek",
                                  Number(e.target.value),
                                )
                              }
                              className="w-16 rounded-md border border-zinc-200 px-2 py-1 text-xs"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={offering.materialStatus}
                              onChange={(e) =>
                                updateOffering(
                                  offering.id,
                                  "materialStatus",
                                  e.target.value as MaterialStatus,
                                )
                              }
                              className="rounded-md border border-zinc-200 px-2 py-1 text-xs"
                            >
                              <option>Pending</option>
                              <option>Prepared</option>
                              <option>Dispatched</option>
                            </select>
                          </td>
                          <td className="px-4 py-3">
                            <input
                              value={offering.dispatchDate}
                              onChange={(e) =>
                                updateOffering(
                                  offering.id,
                                  "dispatchDate",
                                  e.target.value,
                                )
                              }
                              placeholder="e.g. Jun 20, 2026"
                              className="w-32 rounded-md border border-zinc-200 px-2 py-1 text-xs"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <input
                              value={offering.notes}
                              onChange={(e) =>
                                updateOffering(
                                  offering.id,
                                  "notes",
                                  e.target.value,
                                )
                              }
                              placeholder="Dispatch notes"
                              className="w-44 rounded-md border border-zinc-200 px-2 py-1 text-xs"
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </SketchCard>
          </section>
        </section>
      ) : null}
    </div>
  );
}
