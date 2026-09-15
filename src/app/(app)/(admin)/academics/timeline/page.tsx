import { redirect } from "next/navigation";

// Academic-year management lives in the shared School Setup area now.
export default function AcademicsTimelineRedirect() {
  redirect("/setup/academic-years");
}
