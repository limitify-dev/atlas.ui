"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Bag from "@/assets/welcome/bag.png";
import Student from "@/assets/welcome/student.png";
import GraduationCap from "@/assets/welcome/graduation-cap.png";
import Image from "next/image";
import type { StaticImageData } from "next/image";

const images: { src: StaticImageData; alt: string }[] = [
  { src: Bag, alt: "School bag" },
  { src: Student, alt: "Student" },
  { src: GraduationCap, alt: "Graduation cap" },
];

const decorDots = [
  { top: "18%", right: "12%", size: 14, color: "#427AB5", opacity: 0.35 },
  { top: "62%", right: "6%", size: 10, color: "#F7DD7D", opacity: 0.7 },
  { top: "75%", left: "5%", size: 16, color: "#427AB5", opacity: 0.2 },
  { top: "30%", left: "48%", size: 9, color: "#F7DD7D", opacity: 0.6 },
];

const FADE_OUT_MS = 700;

export default function Hero() {
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const id = setInterval(() => {
      setLeaving(true);
      setTimeout(() => {
        setIndex((i) => (i + 1) % images.length);
        setLeaving(false);
      }, FADE_OUT_MS);
    }, 9000);
    return () => clearInterval(id);
  }, []);

  const { src, alt } = images[index];

  return (
    <section id="home" className="hero-section">
      <div
        className="hero-blob"
        style={{
          top: "10%",
          right: "-5%",
          width: 420,
          height: 420,
          background:
            "linear-gradient(135deg, rgba(66,122,181,0.15) 0%, rgba(247,221,125,0.1) 100%)",
        }}
      />
      <div
        className="hero-blob"
        style={{
          bottom: "5%",
          left: "-8%",
          width: 300,
          height: 300,
          borderRadius: "40% 60% 30% 70% / 60% 40% 70% 30%",
          background: "rgba(64,106,175,0.1)",
        }}
      />

      {decorDots.map((d, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            top: d.top,
            right: "right" in d ? d.right : undefined,
            left: "left" in d ? d.left : undefined,
            width: d.size,
            height: d.size,
            borderRadius: "50%",
            background: d.color,
            opacity: d.opacity,
            zIndex: 0,
          }}
        />
      ))}

      <div className="hero-grid">
        <div>
          <h1
            className="atlas-font hero-animate hero-animate-2"
            style={{
              fontSize: "clamp(42px, 5.5vw, 72px)",
              fontWeight: 900,
              lineHeight: 1.08,
              marginBottom: 24,
              letterSpacing: "-2px",
            }}
          >
            Where <span className="shimmer-text">Talent</span>
            <br />
            Begins.
          </h1>

          <p
            className="body-font hero-animate hero-animate-3"
            style={{
              fontSize: 17,
              lineHeight: 1.7,
              color: "#5A4E60",
              maxWidth: 420,
              marginBottom: 40,
              fontWeight: 300,
            }}
          >
            Atlas is the all-in-one school management platform connecting
            students, facilitators, and parents — so every talent gets the
            attention it deserves.
          </p>

          <div
            className="hero-animate hero-animate-4"
            style={{ display: "flex", gap: 16, flexWrap: "wrap" }}
          >
            <Button
              size="md"
              onClick={() => router.push("/get-started?intent=request-demo")}
            >
              <span className="font-semibold">Request Demo</span>
            </Button>
          </div>
        </div>

        <div
          className="hero-visual"
          style={{
            position: "relative",
            height: 400,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Image
            key={index}
            src={src}
            alt={alt}
            className={leaving ? "hero-image-fade-out" : "hero-image-fade-in"}
            style={{ objectFit: "contain", width: "auto", height: "auto" }}
            loading="eager"
          />
        </div>
      </div>
    </section>
  );
}
