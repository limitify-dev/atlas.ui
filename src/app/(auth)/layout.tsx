import React from "react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#F8FAFD] px-4 py-8 sm:px-6 md:px-8">
      {children}
    </div>
  );
}
