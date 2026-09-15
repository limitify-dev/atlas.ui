import AttendanceModuleLayout from "@/components/admin/attendance/AttendanceModuleLayout";
import ModuleGate from "@/components/admin/common/ModuleGate";

export default function AttendanceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ModuleGate module="attendance">
      <AttendanceModuleLayout>{children}</AttendanceModuleLayout>
    </ModuleGate>
  );
}
