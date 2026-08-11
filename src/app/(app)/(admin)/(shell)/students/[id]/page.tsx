import { redirect } from 'next/navigation';

// Student details now live inside the Academics module
// (/academics/students/[id], wrapped in AcademicsModuleLayout). This legacy
// shell route just forwards there so bookmarks/direct URLs stay consistent.
export default async function StudentDetailRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/academics/students/${id}`);
}
