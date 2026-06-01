"use client";

import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import AtlasWall from "@/assets/welcome/AtlasWall.png";
import Image from "next/image";

export default function Hero() {
  const router = useRouter();

  return (
    <section
      id="home"
      className="hero-section"
      style={{
        background:
          "linear-gradient(160deg, #F5FAFF 0%, #F9FBFF 38%, #FFF7EE 70%, #F4F8F5 100%)",
      }}
    >
      <div className="absolute inset-0 z-0 pointer-events-none">
        <Image
          src={AtlasWall}
          alt=""
          fill
          priority
          className="object-cover opacity-90"
          sizes="100vw"
        />
        {/* Base warm-dark tint — matches CTA overlay level */}
        <div className="absolute inset-0 bg-[#100C08]/45" />
        {/* Left-side boost for text legibility */}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(16,12,8,0.55)_0%,rgba(16,12,8,0.35)_40%,rgba(16,12,8,0)_100%)]" />
        {/* Bottom fade into StatsBand warm-dark */}
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#100C08] to-transparent" />
      </div>

      <div className="hero-grid">
        <div>
          <h1
            className="atlas-font hero-animate hero-animate-2"
            style={{
              fontSize: "clamp(50px, 5.5vw, 60px)",
              fontWeight: 600,
              lineHeight: 1.08,
              marginBottom: 24,
              letterSpacing: "-2px",
              color: "#F3F8FF",
            }}
          >
            Build modern <span style={{ color: "#A7CCF2" }}>school</span>
            <br />
            communication
          </h1>

          <p
            className="body-font hero-animate hero-animate-3"
            style={{
              fontSize: 17,
              lineHeight: 1.7,
              color: "rgba(233,242,250,0.92)",
              maxWidth: 450,
              marginBottom: 40,
              fontWeight: 300,
            }}
          >
            Atlas is the modern communication platform connecting schools and
            parents in real time.
          </p>

          <div
            className="hero-animate hero-animate-4"
            style={{ display: "flex", gap: 16, flexWrap: "wrap" }}
          >
            <Button
              size="md"
              onClick={() => router.push("/get-started?intent=book-demo")}
            >
              <span className="font-semibold">Book Demo</span>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
