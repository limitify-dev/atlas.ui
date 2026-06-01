import type { Metadata } from "next";
import GetStartedForm from "@/components/get-started/GetStartedForm";

export const metadata: Metadata = {
  title: "Get Started | Atlas",
  description:
    "Share your school details and schedule an appointment to get started with Atlas.",
};

export default async function GetStartedPage({
  searchParams,
}: {
  searchParams: Promise<{ intent?: string }>;
}) {
  const { intent } = await searchParams;

  return (
    <div className="h-screen overflow-hidden bg-[#100C08]">
      <GetStartedForm initialIntent={intent} />
    </div>
  );
}
