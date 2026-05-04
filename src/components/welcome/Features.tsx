import {
  BarChart,
  ClipboardList,
  GraduationCap,
  MessageCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { features } from "@/constants/welcome";
import Scholar from "@/assets/welcome/scholar.png";
import OnlineEdu from "@/assets/welcome/online-edu.png";
import Image from "next/image";

const iconMap: Record<string, LucideIcon> = {
  ClipboardList,
  GraduationCap,
  MessageCircle,
  BarChart,
};

function FeatureIcon({ name }: { name: string }) {
  const Icon = iconMap[name];
  if (!Icon) return null;
  return <Icon size={20} strokeWidth={1.75} color="white" />;
}

const dots = [
  { top: "18%", left: "52%", size: 14, color: "#F7A35C" },
  { top: "32%", left: "56%", size: 10, color: "#F7A35C" },
  { top: "46%", left: "52%", size: 14, color: "#F7A35C" },
  { top: "60%", left: "56%", size: 10, color: "#F7A35C" },
];

export default function Features() {
  return (
    <section
      id="features"
      className="py-12 px-4 sm:py-16 sm:px-6 md:py-20 lg:py-25 lg:px-8 xl:px-15 bg-white"
    >
      <div className="section-container mx-auto max-w-7xl">
        <div className="section-header mb-8 sm:mb-12 md:mb-16">
          <h2 className="atlas-font section-title text-2xl sm:text-3xl md:text-4xl lg:text-5xl text-center">
            Designed for every role{" "}
            <span style={{ color: "#427AB5" }} className="block sm:inline">
              in your school
            </span>
          </h2>
        </div>

        <div className="flex flex-col lg:grid lg:grid-cols-2 gap-8 md:gap-10 lg:gap-12 items-center">
          {/* Left Column - Image with Stats Card */}
          <div className="relative flex items-center justify-center w-full order-1 lg:order-0">
            <div className="relative flex items-center justify-center h-auto min-h-100 sm:min-h-112.5 md:min-h-125 w-full">
              {/* Background circle */}
              <div className="absolute w-48 h-48 sm:w-56 sm:h-56 md:w-64 md:h-64 lg:w-72 lg:h-72 rounded-full bg-[#F7DD7D]/30" />

              {/* Main Image */}
              <Image
                src={Scholar}
                alt="Scholar"
                width={360}
                height={420}
                style={{ height: "auto" }}
                className="relative z-10 object-contain h-auto w-60 sm:w-70 md:w-[320px] lg:w-90"
                loading="eager"
                priority
              />

              {/* Dots - hidden on mobile, visible on tablet+ */}
              <div className="hidden sm:block">
                {dots.map((d, i) => (
                  <div
                    key={i}
                    style={{
                      position: "absolute",
                      top: d.top,
                      left: d.left,
                      width: d.size,
                      height: d.size,
                      borderRadius: "50%",
                      background: d.color,
                    }}
                  />
                ))}
              </div>

              {/* Stats Card - responsive positioning */}
              <div className="absolute bottom-0 sm:bottom-4 md:bottom-6 lg:bottom-8 left-0 right-0 sm:left-auto bg-white rounded-2xl px-4 py-3 sm:px-5 sm:py-4 shadow-[0_8px_32px_rgba(0,0,0,0.10)] z-20 flex flex-col gap-2 sm:gap-2.5 w-[calc(100%-32px)] sm:w-auto sm:min-w-45 md:min-w-50 lg:min-w-55 mx-4 sm:mx-0">
                <span className="atlas-font text-[11px] sm:text-[12px] md:text-[13px] font-bold text-[#1A1020]">
                  Active Students
                </span>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 rounded-full bg-[#E8F0F9] overflow-hidden">
                    <div className="h-full w-[94%] rounded-full bg-[#427AB5]" />
                  </div>
                  <span className="atlas-font text-[10px] sm:text-[11px] md:text-[12px] font-bold text-[#427AB5]">
                    94%
                  </span>
                </div>
                <span className="atlas-font text-[11px] sm:text-[12px] md:text-[13px] font-bold text-[#1A1020]">
                  Grade Average
                </span>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 rounded-full bg-[#E8F0F9] overflow-hidden">
                    <div className="h-full w-[81%] rounded-full bg-[#F7DD7D]" />
                  </div>
                  <span className="atlas-font text-[10px] sm:text-[11px] md:text-[12px] font-bold text-[#C4A800]">
                    B+
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Features Card */}
          <div className="w-full order-2 lg:order-0">
            <div
              className="rounded-xl p-5 sm:p-6 md:p-7 lg:p-8 relative overflow-hidden w-full"
              style={{
                background: "linear-gradient(135deg, #1A1020 0%, #1A2D4A 100%)",
              }}
            >
              {/* Decorative circles - responsive sizing */}
              <div
                style={{
                  position: "absolute",
                  right: -30,
                  top: -30,
                  width: 160,
                  height: 160,
                  borderRadius: "50%",
                  background: "rgba(255,255,255,0.08)",
                  pointerEvents: "none",
                }}
                className="md:w-50 md:h-50 lg:w-55 lg:h-55"
              />
              <div
                style={{
                  position: "absolute",
                  right: -15,
                  top: -15,
                  width: 100,
                  height: 100,
                  borderRadius: "50%",
                  background: "rgba(255,255,255,0.06)",
                  pointerEvents: "none",
                }}
                className="md:w-30 md:h-30 lg:w-32.5 lg:h-32.5"
              />
              <div
                style={{
                  position: "absolute",
                  left: -30,
                  bottom: -40,
                  width: 150,
                  height: 150,
                  borderRadius: "50%",
                  background: "rgba(247,221,125,0.1)",
                  pointerEvents: "none",
                }}
                className="md:w-45 md:h-45 lg:w-50 lg:h-50"
              />

              {/* Background Image - hidden on mobile */}
              <Image
                src={OnlineEdu}
                alt="Online education"
                width={180}
                height={180}
                style={{ height: "auto" }}
                className="hidden sm:block absolute bottom-16 md:bottom-20 lg:bottom-24 right-0 object-contain opacity-60 pointer-events-none h-auto w-30 md:w-37.5 lg:w-45"
                loading="eager"
              />

              {/* Title */}
              <h3 className="atlas-font text-white text-lg sm:text-xl md:text-[22px] font-900 leading-snug mb-8 sm:mb-10 md:mb-12 lg:mb-14 max-w-full sm:max-w-70 md:max-w-75 lg:max-w-[320px]">
                One <span className="text-[#F7DD7D]">platform</span>. Everything
                connected.
              </h3>

              {/* Features Grid - responsive layout */}
              <div className="grid grid-cols-3 xs:grid-cols-4 sm:grid-cols-5 gap-1.5 sm:gap-2 items-center">
                {features.map((f) => (
                  <div
                    key={f.title}
                    className="flex flex-col items-center gap-0.5 sm:gap-1 rounded-lg px-1.5 py-1.5 sm:px-2 sm:py-2 cursor-default transition-all duration-200 hover:scale-105 hover:opacity-90 w-full"
                    style={{ background: f.color }}
                  >
                    <div className="w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center ">
                      <FeatureIcon name={f.icon} />
                    </div>
                    <span className="body-font text-white text-[8px] sm:text-[9px] text-center leading-tight truncate max-w-full">
                      {f.title}
                    </span>
                  </div>
                ))}

                {/* More button */}
                <div className="flex flex-col items-center rounded-lg gap-0.5 sm:gap-1 w-full cursor-default px-1.5 py-1.5 sm:px-2 sm:py-2">
                  <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-md flex items-center justify-center text-white text-base sm:text-lg font-300 bg-white/10">
                    +
                  </div>
                  <span className="body-font text-white/60 text-[8px] sm:text-[9px] text-center">
                    More
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
