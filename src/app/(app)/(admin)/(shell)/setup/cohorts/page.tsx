import { redirect } from "next/navigation";

// "Cohorts" was renamed to "Academic Years".
export default function CohortsRedirect() {
  redirect("/setup/academic-years");
}
