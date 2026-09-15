import AcademicsModuleLayout from "@/components/admin/academics/AcademicsModuleLayout";
import ModuleGate from "@/components/admin/common/ModuleGate";

export default function AcademicsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ModuleGate module="academics">
      <AcademicsModuleLayout>{children}</AcademicsModuleLayout>
    </ModuleGate>
  );
}
