import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
// Dark-theme overrides. Imported here (not via @import in globals.css) because
// Tailwind v4's PostCSS bundler drops the nested @import and the file never
// reaches the build — see ThemeToggle.
import "./theme-dark.css";
import React from "react";
import { AuthProvider } from "@/context/AuthContext";
import type { AuthUser } from "@/types/auth";
import Providers from "./providers";

// Runs before first paint to apply the saved theme, preventing a flash of
// the wrong mode. Defaults to light when nothing is stored.
const themeInitScript = `
(function () {
  var root = document.documentElement;
  var theme = "light";
  try {
    var t = localStorage.getItem("theme");
    if (t === "dark") theme = "dark";
  } catch (e) {}
  root.classList.toggle("light", theme === "light");
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
})();
`;

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Atlas",
  description: "A school management system built for modern educational institutions.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Read the user cookie server-side so AuthProvider's initial state
  // matches on both server and client — eliminates hydration mismatch.
  let initialUser: AuthUser | null = null;
  try {
    const jar = await cookies();
    const raw = jar.get("atlas_user")?.value;
    if (raw) initialUser = JSON.parse(raw) as AuthUser;
  } catch {
    // Malformed or missing cookie — start unauthenticated
  }

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} light h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <Providers>
          <AuthProvider initialUser={initialUser}>{children}</AuthProvider>
        </Providers>
      </body>
    </html>
  );
}
