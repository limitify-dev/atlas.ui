import AtlasConnectSketch from "@/components/admin/communication/AtlasConnectSketch";
import ModuleGate from "@/components/admin/common/ModuleGate";

export default function MessagesPage() {
  return (
    <ModuleGate module="connect">
      <AtlasConnectSketch />
    </ModuleGate>
  );
}
