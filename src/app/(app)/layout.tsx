import React from "react";
import ScrollToTopProgress from "@/components/shared/ScrollToTopProgress";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <main className="flex-1">{children}</main>
      <ScrollToTopProgress />
    </div>
  );
}
