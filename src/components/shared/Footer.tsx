"use client";

import Image from "next/image";
import Link from "next/link";
import LimitifyLogo from "@/assets/common/limitify.png";

export default function Footer() {
  return (
    <footer className="w-full bg-[#F8FAFD] border-t border-gray-200/50">
      <div className="w-full px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 py-8 md:py-10 lg:py-12">
        {/* Main footer content */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 md:gap-8 max-w-350 mx-auto">
          {/* Logo and Copyright */}
          <div className="flex flex-col items-center md:items-start gap-2 text-center md:text-left">
            <div className="atlas-font text-xl sm:text-2xl font-black tracking-tight text-[#1A1020]">
              Atlas
            </div>
            <div className="body-font text-xs sm:text-sm text-[#8A7E90]">
              © {new Date().getFullYear()} Atlas · A{" "}
              <a
                href="https://limitify.rw"
                className="hover:opacity-100 transition-opacity"
                style={{ opacity: 0.7 }}
                target="_blank"
                rel="noopener noreferrer"
              >
                Limitify
              </a>{" "}
              product.
            </div>
          </div>

          {/* Limitify Brand */}
          <div className="flex items-center justify-center gap-4">
            <a
              href="https://limitify.rw"
              className="hover:opacity-100 transition-opacity"
              style={{ opacity: 0.7 }}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Image
                src={LimitifyLogo}
                alt="Limitify Logo"
                width={120}
                height={40}
                className="invert grayscale-100 object-contain opacity-50 w-auto h-auto"
              />
            </a>
          </div>
        </div>

        {/* Bottom bar with additional info */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-6 border-t border-gray-200/50 max-w-350 mx-auto text-center sm:text-left">
          <div className="body-font text-xs text-[#8A7E90]">
            Empowering education through technology
          </div>
          <div className="body-font text-xs text-[#8A7E90] flex gap-4">
            <Link href="/login" className="hover:text-[#427AB5] transition-colors">
              Portal
            </Link>
            <Link
              href="/privacy-policy"
              className="hover:text-[#427AB5] transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms-of-service"
              className="hover:text-[#427AB5] transition-colors"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
