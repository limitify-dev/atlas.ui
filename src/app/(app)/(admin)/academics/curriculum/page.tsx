import CurriculumSetupSketch from "@/components/admin/academics/curriculum/CurriculumSetupSketch";
import ComingSoonOverlay from "@/components/admin/academics/shared/ComingSoonOverlay";

export default function AcademicsCurriculumPage() {
  return (
    <ComingSoonOverlay
      title="Compliance"
      message="Curriculum compliance tracking is upcoming and will be available shortly."
    >
      <CurriculumSetupSketch />
    </ComingSoonOverlay>
  );
}
