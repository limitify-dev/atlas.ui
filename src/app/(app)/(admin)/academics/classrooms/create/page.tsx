import { redirect } from "next/navigation";

export default function CreateClassroomRedirect() {
  redirect("/setup/classrooms/create");
}
