import SketchCard from "@/components/admin/dashboard/SketchCard";

export default function CommunityCardSketch() {
  return (
    <SketchCard className="border border-[#427AB5]/20 bg-linear-to-br from-[#FFE8BE] via-[#FDE2AA] to-[#F7D98C]">
      <h3 className="atlas-font text-xl font-black tracking-tight text-[#1A1020]">
        Atlas Companion
      </h3>
      <p className="body-font mt-2 text-sm text-[#1A1020]/70">
        Monitor incidents, approve workflows, and receive priority alerts from
        mobile.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        <button className="rounded-xl bg-[#1A1020] px-4 py-2 body-font text-xs font-semibold uppercase tracking-[0.08em] text-white">
          Open Portal
        </button>
      </div>
    </SketchCard>
  );
}
