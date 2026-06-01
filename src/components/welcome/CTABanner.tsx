import Link from "next/link";
import Image from "next/image";
import AtlasWall from "@/assets/welcome/AtlasWall.png";

export default function CTABanner() {
  return (
    <section id="cta" className="relative bg-[#100C08]">
      {/* Full-bleed image */}
      <div className="relative h-160 w-full overflow-hidden sm:h-175">
        <Image
          src={AtlasWall}
          alt="Parents and families connected through Atlas"
          fill
          className="object-cover object-center"
          priority={false}
        />

        {/* Gradient: opaque warm-dark at edges, transparent in the middle so image shows */}
        <div className="absolute inset-0 bg-linear-to-b from-[#100C08] via-[#100C08]/25 to-[#100C08]" />

        {/* Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <h2 className="atlas-font max-w-2xl text-[clamp(34px,4.5vw,60px)] leading-[1.05] tracking-[-0.03em] text-white [text-shadow:0_2px_24px_rgba(0,0,0,0.6)]">
            Every family.{" "}
            <span className="text-[#427AB5]">Always informed.</span>
          </h2>

          <p className="body-font mx-auto mt-5 max-w-md text-[16px] leading-[1.75] text-white/55 [text-shadow:0_1px_8px_rgba(0,0,0,0.8)]">
            Join schools already giving parents real-time visibility into their
            child's school day — from attendance alerts to report cards,
            delivered instantly through channels families actually use.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/get-started?intent=book-demo"
              className="btn-primary btn-primary-lg"
            >
              <span>Book Demo</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
