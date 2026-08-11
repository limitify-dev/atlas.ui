import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import React from "react";
import { AuthProvider } from "@/context/AuthContext";
import type { AuthUser } from "@/types/auth";
import Providers from "./providers";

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
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Providers>
          <AuthProvider initialUser={initialUser}>{children}</AuthProvider>
        </Providers>
      </body>
    </html>
  );
}
