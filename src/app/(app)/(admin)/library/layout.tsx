import LibraryModuleLayout from "@/components/admin/library/LibraryModuleLayout";

export default function LibraryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <LibraryModuleLayout>{children}</LibraryModuleLayout>;
}
