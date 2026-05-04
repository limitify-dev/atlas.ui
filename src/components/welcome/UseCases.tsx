"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import Image from "next/image";
import Students from "@/assets/welcome/students.png";
import Staff from "@/assets/welcome/staff.jpg";
import Parents from "@/assets/welcome/parents.jpg";
import Facilitators from "@/assets/welcome/facilitators.jpg";

import { useCases } from "@/constants/welcome";

// Extended detailed points for each role
const roleDetails: Record<
  string,
  { detailedPoints: string[]; features: string[] }
> = {
  Students: {
    detailedPoints: [
      "Access course materials anytime, anywhere",
      "Submit assignments and track grades in real-time",
      "Join virtual classrooms and live sessions",
      "Get instant notifications for deadlines and events",
      "Collaborate with peers on group projects",
    ],
    features: ["24/7 Access", "Mobile App", "Progress Tracking"],
  },
  Facilitators: {
    detailedPoints: [
      "Create and manage course content easily",
      "Grade assignments with automated tools",
      "Monitor student progress with analytics",
      "Schedule classes and send announcements",
      "Communicate with parents and students",
    ],
    features: ["Analytics", "Gradebook", "Parent Portal"],
  },
  Parents: {
    detailedPoints: [
      "Track your child's academic progress",
      "Receive real-time attendance updates",
      "View report cards and teacher feedback",
      "Schedule parent-teacher conferences",
      "Get notified about school events",
    ],

    features: ["Real-time Updates", "Progress Reports", "Direct Messaging"],
  },
  Staffs: {
    detailedPoints: [
      "Manage all operations from one dashboard",
      "Generate detailed reports and analytics",
      "Handle admissions and enrollment",
      "Manage staff and class schedules",
      "Monitor school finances and fees",
    ],

    features: ["Analytics", "Reports", "Automation"],
  },
};

const visualCards = [
  {
    src: Students,
    alt: "Student learning",
    rotate: "-6deg",
    x: "-15%",
    y: "-5%",
    zIndex: 10,
  },
  {
    src: Facilitators,
    alt: "Facilitator teaching",
    rotate: "2deg",
    x: "0%",
    y: "5%",
    zIndex: 20,
  },
  {
    src: Parents,
    alt: "Parent monitoring",
    rotate: "8deg",
    x: "18%",
    y: "-2%",
    zIndex: 10,
  },
  {
    src: Staff,
    alt: "Staff managing",
    rotate: "-4deg",
    x: "-10%",
    y: "10%",
    zIndex: 15,
  },
];

export default function UseCases() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = useCases[activeIndex];
  const details = roleDetails[active.role] || roleDetails.Students;

  // Auto-rotate through use cases
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % useCases.length);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section id="use-cases" className="bg-[#EFF5FB] py-20 px-6">
      <div className="section-container">
        <div className="mx-auto grid max-w-280 items-center gap-14 lg:grid-cols-2">
          {/* Left: Animated Card Gallery */}
          <div className="relative mx-auto flex h-105 w-full max-w-130 items-center justify-center overflow-hidden">
            {visualCards.map((card, idx) => {
              const isFocused = idx === activeIndex % visualCards.length;
              return (
                <motion.div
                  key={card.alt}
                  className="absolute h-100 w-85 overflow-hidden rounded-xl border border-white/60 bg-white/60"
                  style={{
                    transform: `translateX(${card.x}) translateY(${card.y}) rotate(${card.rotate})`,
                    zIndex: isFocused ? 30 : card.zIndex,
                  }}
                  animate={{
                    scale: isFocused ? 1 : 0.85,
                    opacity: isFocused ? 1 : 0,
                    rotate: isFocused ? 0 : parseInt(card.rotate),
                  }}
                  transition={{ duration: 0.5, type: "spring", stiffness: 200 }}
                >
                  <Image
                    src={card.src}
                    alt={card.alt}
                    fill
                    sizes="520px, 340px"
                    className="object-cover"
                    priority={idx === 1}
                  />
                </motion.div>
              );
            })}
          </div>

          {/* Right: Animated Content Panel */}
          <div className="mx-auto w-full max-w-130">
            <h2 className="atlas-font text-[clamp(32px,4vw,52px)] font-black leading-[1.05] tracking-[-0.02em] text-[#1A1020]">
              Built for <span className="shimmer-text">everyone</span>!
            </h2>
            <p className="body-font mt-4 text-[17px] leading-7 text-[#5A6472]">
              A streamlined system that helps staff, teachers, students, and
              parents stay organized, connected, and in sync—without the
              complexity.
            </p>

            {/* Animated Content Card */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeIndex}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4 }}
                className="mt-7 rounded-2xl bg-white/40 p-6  backdrop-blur-sm"
              >
                <h3 className="atlas-font text-2xl font-black leading-tight text-[#1A1020]">
                  {active.role}
                </h3>
                <p className="body-font mt-2 text-sm leading-6 text-[#5A6472]">
                  {active.tagline}
                </p>

                {/* Detailed Points with smaller font */}
                <div className="mt-5 space-y-2.5">
                  {details.detailedPoints.map((point, idx) => (
                    <motion.div
                      key={point}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.08 }}
                      className="body-font flex items-start gap-2.5 text-sm leading-6 text-[#283344]"
                    >
                      <CheckCircle2
                        size={14}
                        style={{
                          color: active.color,
                          marginTop: 3,
                          flexShrink: 0,
                        }}
                      />
                      <span>{point}</span>
                    </motion.div>
                  ))}
                </div>

                {/* Feature Tags */}
                <div className="mt-5 flex flex-wrap gap-2">
                  {details.features.map((feature) => (
                    <span
                      key={feature}
                      className="rounded-full px-2.5 py-1 text-xs font-medium"
                      style={{
                        backgroundColor: `${active.color}10`,
                        color: active.color,
                      }}
                    >
                      {feature}
                    </span>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Bottom Linear Slide Indicators */}
            <div className="mt-8 flex items-center justify-center gap-2">
              {useCases.map((item, idx) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className="group relative h-1 rounded-full transition-all duration-300"
                  style={{
                    width: idx === activeIndex ? 32 : 8,
                    background: idx === activeIndex ? item.color : "#CBD5E1",
                  }}
                  aria-label={`Go to ${item.role}`}
                >
                  <span
                    className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-medium opacity-0 transition-opacity group-hover:opacity-100"
                    style={{ color: item.color }}
                  >
                    {item.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
