"use client";

import { useEffect, useState } from "react";
import { ChevronUp } from "lucide-react";

export default function ScrollToTopProgress() {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const current = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(current / max, 1) : 0;

      setProgress(ratio * 100);
      setVisible(current > 180);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  return (
    <button
      type="button"
      aria-label="Scroll to top"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className="fixed bottom-5 right-5 z-[120] transition-all duration-300"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(18px)",
        pointerEvents: visible ? "auto" : "none",
      }}
    >
      <span
        className="flex items-center justify-center rounded-full p-[3px] shadow-[0_10px_24px_rgba(26,16,32,0.22)]"
        style={{
          background: `conic-gradient(#427AB5 ${progress * 3.6}deg, rgba(66,122,181,0.2) 0deg)`,
        }}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#1A1020]">
          <ChevronUp size={18} strokeWidth={2.4} />
        </span>
      </span>
    </button>
  );
}
