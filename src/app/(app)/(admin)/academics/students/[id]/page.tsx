import { redirect } from "next/navigation";

// Student details are a shared page under the admin shell (/students/[id]),
// not nested in the Academics module layout. This route forwards there so
// links and bookmarks from within Academics keep working.
export default async function AcademicsStudentDetailRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/students/${id}`);
}
