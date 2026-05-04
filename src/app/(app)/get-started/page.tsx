import type { Metadata } from "next";
import Link from "next/link";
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
    <>
      <div
        className="fixed top-0 z-110 w-full border-b border-[#E6ECF4] backdrop-blur-md"
        style={{
          background: "rgba(248, 250, 253, 0.92)",
        }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 md:px-8 lg:px-12">
          <span className="atlas-font text-2xl font-black tracking-tight text-[#1A1020]">
            Atlas
          </span>
          <Link
            href="/welcome"
            className="body-font text-sm font-medium text-[#427AB5] hover:underline"
          >
            Back to Welcome
          </Link>
        </div>
      </div>
      <div className="pt-12">
        <GetStartedForm initialIntent={intent} />
      </div>
    </>
  );
}
