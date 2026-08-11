import ParentProfile from "@/components/admin/parents/ParentProfile";

export default async function ParentProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ParentProfile parentId={id} />;
}
