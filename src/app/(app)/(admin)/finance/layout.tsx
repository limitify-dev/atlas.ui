import FinanceModuleLayout from "@/components/admin/finance/FinanceModuleLayout";

export default function FinanceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <FinanceModuleLayout>{children}</FinanceModuleLayout>;
}
