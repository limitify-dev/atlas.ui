import CardManagementSketch from "@/components/admin/tools/CardManagementSketch";
import ModuleGate from "@/components/admin/common/ModuleGate";

export default function ToolsCardsPage() {
  return (
    <ModuleGate module="attendance">
      <CardManagementSketch />
    </ModuleGate>
  );
}
