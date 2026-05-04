import AcademicsModuleLayout from "@/components/admin/academics/AcademicsModuleLayout";

export default function AcademicsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AcademicsModuleLayout>{children}</AcademicsModuleLayout>;
}
