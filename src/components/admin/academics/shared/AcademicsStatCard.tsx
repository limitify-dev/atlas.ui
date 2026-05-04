interface AcademicsStatCardProps {
  label: string;
  value: string;
  note?: string;
  tone?: "indigo" | "peach" | "mint" | "rose";
}

const toneMap = {
  indigo: "bg-[#FFE8BE] text-[#406AAF]",
  peach: "bg-[#FFE8BE] text-[#406AAF]",
  mint: "bg-[#FFE8BE] text-[#427AB5]",
  rose: "bg-[#FFE8BE] text-[#406AAF]",
};

export default function AcademicsStatCard({
  label,
  value,
  note,
  tone = "indigo",
}: AcademicsStatCardProps) {
  return (
    <article className="rounded-xl border border-zinc-200/80 bg-white p-4">
      <p className="body-font text-xs text-zinc-400">{label}</p>
      <p className="atlas-font mt-2 text-2xl font-black tracking-tight text-[#1A1020]">
        {value}
      </p>
      {note ? (
        <span
          className={`mt-2 inline-flex rounded-full px-2.5 py-1 body-font text-[11px] font-semibold ${toneMap[tone]}`}
        >
          {note}
        </span>
      ) : null}
    </article>
  );
}
