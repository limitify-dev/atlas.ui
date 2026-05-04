import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service | Atlas",
  description: "Review the terms that govern use of the Atlas platform.",
};

export default function TermsOfServicePage() {
  return (
    <section className="w-full bg-[#F8FAFD] text-[#1A1020] py-16 px-4 sm:px-6 md:px-8 lg:px-12">
      <article className="max-w-4xl mx-auto rounded-3xl border border-[#E2E8F0] bg-white p-6 sm:p-8 md:p-10 shadow-sm">
        <p className="body-font text-xs uppercase tracking-[0.2em] text-[#427AB5]">
          Atlas Legal
        </p>
        <h1 className="atlas-font mt-3 text-3xl sm:text-4xl font-black tracking-tight">
          Terms of Service
        </h1>
        <p className="body-font mt-3 text-sm sm:text-base text-[#6E6275]">
          Effective date: April 22, 2026
        </p>

        <div className="body-font mt-8 space-y-6 text-sm sm:text-base leading-7 text-[#2E2435]">
          <p>
            These Terms govern your use of Atlas. By accessing or using the
            platform, you agree to comply with these Terms and applicable laws.
          </p>

          <div>
            <h2 className="atlas-font text-xl font-extrabold">
              Eligibility and Accounts
            </h2>
            <p className="mt-2">
              You are responsible for maintaining the confidentiality of account
              credentials and for activities that occur under your account.
            </p>
          </div>

          <div>
            <h2 className="atlas-font text-xl font-extrabold">
              Acceptable Use
            </h2>
            <p className="mt-2">
              You agree not to misuse Atlas, interfere with service operations,
              attempt unauthorized access, or upload harmful or unlawful
              content.
            </p>
          </div>

          <div>
            <h2 className="atlas-font text-xl font-extrabold">
              Intellectual Property
            </h2>
            <p className="mt-2">
              Atlas and related materials are owned by their respective rights
              holders. No rights are granted except as expressly stated in these
              Terms.
            </p>
          </div>

          <div>
            <h2 className="atlas-font text-xl font-extrabold">
              Service Availability
            </h2>
            <p className="mt-2">
              We aim to keep Atlas available and reliable, but we do not
              guarantee uninterrupted access. We may update or suspend features
              when necessary.
            </p>
          </div>

          <div>
            <h2 className="atlas-font text-xl font-extrabold">
              Limitation of Liability
            </h2>
            <p className="mt-2">
              To the fullest extent permitted by law, Atlas is provided &quot;as
              is&quot; without warranties of any kind, and liability is limited
              for indirect or consequential damages.
            </p>
          </div>

          <div>
            <h2 className="atlas-font text-xl font-extrabold">
              Changes to Terms
            </h2>
            <p className="mt-2">
              We may update these Terms from time to time. Continued use of
              Atlas after updates means you accept the revised Terms.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-4 body-font text-sm">
          <Link
            href="/privacy-policy"
            className="text-[#427AB5] hover:underline"
          >
            Read Privacy Policy
          </Link>
          <span className="text-[#C7C0CB]">•</span>
          <Link href="/welcome" className="text-[#427AB5] hover:underline">
            Back to Welcome
          </Link>
        </div>
      </article>
    </section>
  );
}
