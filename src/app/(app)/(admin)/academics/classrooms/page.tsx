import { redirect } from "next/navigation";

// Classroom management moved to the shared School Setup area so it's available
// regardless of the Academics module. This forwards old links/bookmarks.
export default function ClassroomsRedirect() {
  redirect("/setup/classrooms");
}
