import Digital from "@/assets/welcome/digital.png";
import Image from "next/image";

export default function About() {
  return (
    <section
      id="about"
      className="relative overflow-hidden bg-white px-6 py-24 md:px-10 lg:px-15"
    >
      <div className="section-container">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div className="relative flex min-h-130 items-center justify-center">
            <div className="absolute left-6 top-10 h-64 w-64 rounded-full bg-[#F7DD7D]/35 blur-2xl" />
            <div className="absolute right-10 top-20 h-48 w-48 rounded-full bg-[#8FE3CF]/25 blur-2xl" />

            <div className="relative z-10 flex h-110 w-full max-w-130 items-center justify-center rounded-[34px] bg-[#F8FBFF] shadow-[0_18px_60px_rgba(26,16,32,0.06)]">
              <Image
                src={Digital}
                alt="School management system"
                width={360}
                height={420}
                className="h-auto w-70 object-contain md:w-85"
                priority
              />

              <div className="absolute left-6 top-6 rounded-2xl bg-white px-4 py-3 shadow-[0_10px_30px_rgba(26,16,32,0.08)]">
                <p className="atlas-font text-[12px] font-bold text-[#1A1020]">
                  Easy to use
                </p>
                <p className="body-font mt-1 text-[12px] text-[#5A6472]">
                  Clean workflows with less friction
                </p>
              </div>

              <div className="absolute bottom-6 right-6 rounded-2xl bg-white px-4 py-3 shadow-[0_10px_30px_rgba(26,16,32,0.08)]">
                <p className="atlas-font text-[12px] font-bold text-[#427AB5]">
                  Minimal yet powerful
                </p>
                <p className="body-font mt-1 text-[12px] text-[#5A6472]">
                  Built for daily use at scale
                </p>
              </div>
            </div>

            <div className="absolute left-0 bottom-20 grid grid-cols-4 gap-2 opacity-40">
              {Array.from({ length: 12 }).map((_, i) => (
                <span
                  key={i}
                  className="h-1.5 w-1.5 rounded-full bg-[#1A1020]/35"
                />
              ))}
            </div>
          </div>

          <div className="max-w-140">
            <span className="body-font inline-block text-[12px] font-semibold uppercase tracking-[0.18em] text-[#427AB5]">
              About the platform
            </span>

            <h2 className="atlas-font mt-4 text-[clamp(34px,4vw,54px)] font-black leading-[1.04] tracking-[-0.03em] text-[#1A1020]">
              Simple on the surface,{" "}
              <span className="text-[#427AB5]">powerful underneath</span>
            </h2>

            <p className="body-font mt-6 text-[16px] leading-8 text-[#5A6472]">
              Designed for modern schools, this system brings everything into
              one calm and intuitive experience. It removes the clutter of
              disconnected tools and replaces it with a workflow that feels
              natural from day one.
            </p>

            <p className="body-font mt-4 text-[16px] leading-8 text-[#5A6472]">
              Every interaction is built to be clear, fast, and easy to
              understand—so staff can work efficiently, facilitators can stay
              focused, and institutions can operate with more confidence.
            </p>

            <p className="body-font mt-4 text-[16px] leading-8 text-[#5A6472]">
              Behind its minimal interface is a robust system capable of
              supporting real school operations at scale, making it a smart
              choice for institutions that want both elegance and performance.
            </p>

            <div className="mt-8 flex items-center gap-4">
              <div className="h-3 w-3 rounded-full bg-[#427AB5]" />
              <div className="h-3 w-3 rounded-full bg-[#F7DD7D]" />
              <div className="h-3 w-3 rounded-full bg-[#8FE3CF]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
