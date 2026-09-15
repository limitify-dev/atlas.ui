import TeachersManagementSketch from "@/components/admin/teachers/TeachersManagementSketch";
import ModuleGate from "@/components/admin/common/ModuleGate";

export default function TeachersPage() {
  return (
    <ModuleGate module={["academics", "finance", "attendance"]}>
      <TeachersManagementSketch />
    </ModuleGate>
  );
}
