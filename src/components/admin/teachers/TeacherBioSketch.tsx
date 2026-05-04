import SketchCard from "@/components/admin/common/SketchCard";

const details = [
  ["Department", "Sciences"],
  ["Primary Subject", "Physics"],
  ["Secondary Subject", "Mathematics"],
  ["Qualification", "B.Ed Science"],
  ["Experience", "7 years"],
  ["Employment Type", "Full Time"],
  ["Joining Date", "05, June 2019"],
  ["Homeroom", "Class 10 Blue"],
  ["Email", "j.owino@atlas.school"],
  ["Phone", "+254 722 300 411"],
];

export default function TeacherBioSketch() {
  return (
    <SketchCard
      title="Teacher Profile"
      className="bg-white border border-zinc-200/70"
    >
      <div className="flex flex-col items-center text-center">
        <div className="relative mb-4 h-26 w-26 rounded-full border-4 border-[#406AAF] p-1">
          <div className="h-full w-full rounded-full bg-zinc-100" />
        </div>

        <h4 className="atlas-font text-[26px] font-black tracking-tight text-[#1A1020]">
          Jacob Owino <span className="text-[#F7DD7D]">(T-204)</span>
        </h4>
        <p className="body-font mt-1 text-sm text-zinc-500">Senior Teacher</p>
      </div>

      <div className="mt-5 overflow-hidden rounded-xl border border-zinc-100">
        <div className="body-font flex items-center justify-between bg-[#FFE8BE] px-4 py-2 text-sm font-medium text-[#1A1020]">
          <span>Professional Details</span>
          <span>^</span>
        </div>
        <div className="max-h-76 divide-y divide-zinc-100 overflow-y-auto bg-white [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {details.map(([k, v]) => (
            <div
              key={k}
              className="grid grid-cols-2 gap-3 px-4 py-2.5 body-font text-sm"
            >
              <span className="text-zinc-400">{k}:</span>
              <span className="text-[#1A1020]">{v}</span>
            </div>
          ))}
        </div>
      </div>
    </SketchCard>
  );
}
