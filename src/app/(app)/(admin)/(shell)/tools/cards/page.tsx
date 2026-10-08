import CardsReadOnlyView from "@/components/admin/tools/CardsReadOnlyView";
import ModuleGate from "@/components/admin/common/ModuleGate";

export default function ToolsCardsPage() {
  return (
    <ModuleGate module="attendance">
      <CardsReadOnlyView />
    </ModuleGate>
  );
}
