import { stats } from "@/constants/welcome";

export default function StatsBand() {
  return (
    <section className="bg-[#100C08] px-6 py-16 sm:px-10 sm:py-20 md:px-14">
      <div className="mx-auto flex max-w-7xl flex-col items-start gap-10 md:flex-row md:items-center md:gap-20">

        {/* Intro text */}
        <div className="shrink-0">
          <p className="atlas-font text-[clamp(22px,2.8vw,34px)] font-semibold leading-[1.2] text-white">
            Everything You Need
            <br />
            in <span className="text-[#427AB5]">One Place</span>
          </p>
        </div>

        {/* Stats grid */}
        <div className="grid w-full grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-8">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className="flex flex-col gap-1.5 transition-transform duration-200 hover:-translate-y-1"
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <p className="atlas-font text-[clamp(32px,3.5vw,44px)] leading-none tracking-[-0.03em] text-white">
                {s.value}
              </p>
              <p className="body-font text-[13px] leading-[1.4] text-[#4A6278]">
                {s.label}
              </p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
