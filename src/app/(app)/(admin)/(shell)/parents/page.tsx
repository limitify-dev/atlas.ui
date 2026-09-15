import ParentsManagement from "@/components/admin/parents/ParentsManagement";
import ModuleGate from "@/components/admin/common/ModuleGate";

export default function ParentsPage() {
  return (
    <ModuleGate module={["academics", "finance"]}>
      <ParentsManagement />
    </ModuleGate>
  );
}
