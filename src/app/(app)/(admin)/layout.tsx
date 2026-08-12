import { MessagesNotificationsProvider } from "@/context/MessagesNotificationsContext";

// Plain pass-through — each sub-group provides its own shell.
// (shell)/ → AdminShell for full admin pages
// finance/ → FinanceModuleLayout
// academics/ → AcademicsModuleLayout
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <MessagesNotificationsProvider>{children}</MessagesNotificationsProvider>
  );
}
