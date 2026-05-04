import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy | Atlas",
  description: "Learn how Atlas collects, uses, and protects your information.",
};

export default function PrivacyPolicyPage() {
  return (
    <section className="w-full bg-[#F8FAFD] text-[#1A1020] py-16 px-4 sm:px-6 md:px-8 lg:px-12">
      <article className="max-w-4xl mx-auto rounded-3xl border border-[#E2E8F0] bg-white p-6 sm:p-8 md:p-10 shadow-sm">
        <p className="body-font text-xs uppercase tracking-[0.2em] text-[#427AB5]">
          Atlas Legal
        </p>
        <h1 className="atlas-font mt-3 text-3xl sm:text-4xl font-black tracking-tight">
          Privacy Policy
        </h1>
        <p className="body-font mt-3 text-sm sm:text-base text-[#6E6275]">
          Effective date: April 22, 2026
        </p>

        <div className="body-font mt-8 space-y-6 text-sm sm:text-base leading-7 text-[#2E2435]">
          <p>
            Atlas is committed to protecting your personal information. This
            policy explains what data we collect, how we use it, and the
            choices available to you.
          </p>

          <div>
            <h2 className="atlas-font text-xl font-extrabold">Information We Collect</h2>
            <p className="mt-2">
              We may collect account information, school profile details,
              attendance and academic records, and basic technical data such as
              browser type and device information.
            </p>
          </div>

          <div>
            <h2 className="atlas-font text-xl font-extrabold">How We Use Information</h2>
            <p className="mt-2">
              We use collected information to operate and improve Atlas,
              provide support, communicate product updates, and maintain platform
              security.
            </p>
          </div>

          <div>
            <h2 className="atlas-font text-xl font-extrabold">Data Sharing</h2>
            <p className="mt-2">
              We do not sell personal information. Data may be shared with
              trusted service providers that help us deliver Atlas, subject to
              contractual confidentiality and security obligations.
            </p>
          </div>

          <div>
            <h2 className="atlas-font text-xl font-extrabold">Data Retention</h2>
            <p className="mt-2">
              We retain data for as long as needed to provide services, comply
              with legal obligations, and resolve disputes.
            </p>
          </div>

          <div>
            <h2 className="atlas-font text-xl font-extrabold">Your Rights</h2>
            <p className="mt-2">
              Depending on applicable law, you may request access, correction,
              deletion, or export of your information.
            </p>
          </div>

          <div>
            <h2 className="atlas-font text-xl font-extrabold">Contact</h2>
            <p className="mt-2">
              For privacy questions, contact us at{" "}
              <a className="text-[#427AB5] hover:underline" href="mailto:privacy@atlas.app">
                privacy@atlas.app
              </a>
              .
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-4 body-font text-sm">
          <Link href="/terms-of-service" className="text-[#427AB5] hover:underline">
            Read Terms of Service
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
