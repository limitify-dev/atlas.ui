import ReportsAnalyticsSketch from "@/components/admin/academics/reports/ReportsAnalyticsSketch";
import ComingSoonOverlay from "@/components/admin/academics/shared/ComingSoonOverlay";

export default function AcademicsReportsPage() {
  return (
    <ComingSoonOverlay
      title="Reports & Analytics"
      message="Academic reports and analytics are upcoming and will be available shortly."
    >
      <ReportsAnalyticsSketch />
    </ComingSoonOverlay>
  );
}
