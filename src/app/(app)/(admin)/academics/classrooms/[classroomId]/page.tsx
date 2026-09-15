import { redirect } from "next/navigation";

export default async function ClassroomDetailRedirect({
  params,
}: {
  params: Promise<{ classroomId: string }>;
}) {
  const { classroomId } = await params;
  redirect(`/setup/classrooms/${classroomId}`);
}
