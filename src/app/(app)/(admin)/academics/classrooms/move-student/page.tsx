import { redirect } from "next/navigation";

export default function MoveStudentRedirect() {
  redirect("/setup/classrooms/move-student");
}
