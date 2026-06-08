import StaffDetailSketch from "@/components/admin/staff/StaffDetailSketch";

export default async function StaffDetails({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <StaffDetailSketch id={id} />;
}
