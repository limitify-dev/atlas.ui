import LogisticsModuleLayout from "@/components/admin/logistics/LogisticsModuleLayout";
import { LogisticsMockProvider } from "@/components/admin/logistics/LogisticsMockContext";

export default function LogisticsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LogisticsMockProvider>
      <LogisticsModuleLayout>{children}</LogisticsModuleLayout>
    </LogisticsMockProvider>
  );
}
