import FinanceModuleLayout from "@/components/admin/finance/FinanceModuleLayout";
import ModuleGate from "@/components/admin/common/ModuleGate";

export default function FinanceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ModuleGate module="finance">
      <FinanceModuleLayout>{children}</FinanceModuleLayout>
    </ModuleGate>
  );
}
