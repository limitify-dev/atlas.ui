"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import Button from "@/components/ui/Button";
import Logo from "@/assets/common/atlas-icon.png";
import Image from "next/image";
import Link from "next/link";

const navLinks = ["Product", "Solutions", "How It Works", "About"];

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const onScroll = () => {
      const crossed = window.scrollY > 20;
      if (crossed !== scrolled) setScrolled(crossed);
    };
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, [scrolled]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [mobileMenuOpen]);

  const handleLinkClick = (link: string) => {
    setMobileMenuOpen(false);
    if (link === "Product") {
      const footer = document.querySelector("footer");
      if (footer) footer.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (link === "How It Works") {
      const works = document.getElementById("how-it-works");
      if (works) works.scrollIntoView({ behavior: "smooth" });
      return;
    }
    const element = document.getElementById(
      link.toLowerCase().replace(" ", "-"),
    );
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleGetStartedClick = () => {
    setMobileMenuOpen(false);
    router.push("/get-started?intent=get-started");
  };

  return (
    <>
      <nav
        className="body-font"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          padding: "16px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: scrolled ? "rgba(16,12,8,0.92)" : "transparent",
          backdropFilter: scrolled ? "blur(14px)" : "none",
          transition: "all 0.3s ease",
          boxShadow: scrolled ? "0 1px 20px rgba(0,0,0,0.35)" : "none",
        }}
      >
        {/* Logo */}

        <div
          className="flex items-center gap-3 justify-center"
          style={{
            fontSize: "clamp(20px, 5vw, 26px)",
          }}
        >
          <Image
            src={Logo}
            alt="Atlas Logo"
            width={36}
            height={36}
            className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-xl p-1.5 bg-white/90 shadow-[0_6px_20px_rgba(20,34,50,0.18)] ring-1 ring-white/70"
          />
          <span
            className="atlas-brand transition-colors"
            style={{ color: "#FFFFFF" }}
          >
            Atlas
          </span>
        </div>

        {/* Desktop Navigation */}
        <div
          className="hidden md:flex"
          style={{ gap: "clamp(20px, 3vw, 36px)" }}
        >
          {navLinks.map((l) => (
            <button
              key={l}
              onClick={() => handleLinkClick(l)}
              className="nav-link cursor-pointer text-sm md:text-base transition-colors hover:opacity-70"
              style={{
                background: "none",
                border: "none",
                padding: 0,
                color: "#FFFFFF",
              }}
            >
              {l}
            </button>
          ))}
        </div>

        {/* Desktop Buttons */}
        <div className="hidden sm:flex items-center gap-3">
          <Link
            href="/login"
            className="body-font text-sm text-white/50 transition-colors hover:text-white/80"
          >
            Sign In
          </Link>
          <button
            className="bg-[#427ab5] text-white px-4 py-2 rounded-lg transition-colors hover:bg-[#427ab5da]"
            onClick={handleGetStartedClick}
          >
            Get Started
          </button>
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="block md:hidden p-2 rounded-lg transition-colors"
          style={{
            color: "#FFFFFF",
            background: "transparent",
          }}
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          style={{
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(16,12,8,0.97)",
            backdropFilter: "blur(20px)",
          }}
        >
          <div className="flex flex-col items-center justify-center min-h-screen gap-8 p-8">
            {/* Navigation Links */}
            <div className="flex flex-col items-center gap-6 w-full">
              {navLinks.map((l, idx) => (
                <button
                  key={l}
                  onClick={() => handleLinkClick(l)}
                  className="text-lg font-thin text-white/80 transition-all hover:scale-105 hover:text-white"
                  style={{
                    animation: `fadeInUp 0.3s ease ${idx * 0.05}s both`,
                  }}
                >
                  {l}
                </button>
              ))}
              <div className="pt-4 flex flex-col items-center gap-4">
                <Button size="sm" onClick={handleGetStartedClick}>
                  Get Started
                </Button>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="body-font text-sm text-white/40 transition-colors hover:text-white/70"
                >
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add animation keyframes */}
      <style jsx>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </>
  );
}
