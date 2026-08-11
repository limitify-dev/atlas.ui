"use client";

import { useState } from "react";
import AdminSidebar from "@/components/admin/Sidebar";
import AdminTopBar from "@/components/admin/TopBar";
import { useAuth } from "@/context/AuthContext";
import { MessagesNotificationsProvider } from "@/context/MessagesNotificationsContext";

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const { user } = useAuth();

  // Staff users should not see the full admin sidebar
  const isStaff = user?.role === 'STAFF';

  if (isStaff) {
    return (
      <MessagesNotificationsProvider>
        <div className="flex flex-col h-screen overflow-hidden">
          <AdminTopBar />
          <main className="flex-1 overflow-y-auto">
            {children}
          </main>
        </div>
      </MessagesNotificationsProvider>
    );
  }

  return (
    <MessagesNotificationsProvider>
      <div className="flex h-screen overflow-hidden">
        <AdminSidebar
          collapsed={collapsed}
          onToggle={() => setCollapsed((c) => !c)}
        />
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          <AdminTopBar />
          <main className="flex-1 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </MessagesNotificationsProvider>
  );
}
