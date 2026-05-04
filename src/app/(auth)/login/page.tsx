import Link from "next/link";

export default function LoginPage() {
  return (
    <section className="relative mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center overflow-hidden rounded-3xl border border-[#DDE7F2] bg-white shadow-[0_20px_70px_rgba(26,16,32,0.08)] lg:grid-cols-2">
      <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#427AB5]/15 blur-3xl" />
      <div className="absolute -bottom-24 left-6 h-64 w-64 rounded-full bg-[#F7DD7D]/24 blur-3xl" />

      <aside
        className="relative hidden h-full flex-col justify-between overflow-hidden p-10 text-white lg:flex"
        style={{
          background: "linear-gradient(135deg, #1A1020 0%, #1A2D4A 100%)",
        }}
      >
        <div>
          <h1
            className="mt-4 text-5xl font-black leading-[1.02] tracking-tight"
            style={{ fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}
          >
            Welcome
            <br />
            back.
          </h1>
          <p
            className="mt-6 max-w-sm text-[15px] leading-7 text-white/70"
            style={{ fontFamily: '"DM Sans", system-ui, sans-serif' }}
          >
            Sign in to manage classes, students, facilitators, attendance, and
            communication in one connected workspace.
          </p>
        </div>

        <div
          style={{
            position: "absolute",
            right: -60,
            top: -60,
            width: 280,
            height: 280,
            borderRadius: "50%",
            background: "rgba(66,122,181,0.2)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 200,
            bottom: -80,
            width: 200,
            height: 200,
            borderRadius: "50%",
            background: "rgba(247,221,125,0.1)",
          }}
        />
      </aside>

      <article className="relative p-6 sm:p-8 md:p-10 lg:p-12">
        <div className="mb-8 flex items-center justify-between">
          <span
            className="text-2xl font-black tracking-tight text-[#1A1020]"
            style={{ fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}
          >
            Atlas
          </span>
          <Link
            href="/welcome"
            className="text-sm font-medium text-[#427AB5] hover:underline"
            style={{ fontFamily: '"DM Sans", system-ui, sans-serif' }}
          >
            Back to site
          </Link>
        </div>

        <h2
          className="text-3xl font-black leading-tight text-[#1A1020]"
          style={{ fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' }}
        >
          Sign in to your portal
        </h2>
        <p
          className="mt-2 text-[15px] text-[#677588]"
          style={{ fontFamily: '"DM Sans", system-ui, sans-serif' }}
        >
          Use your school account credentials to continue.
        </p>

        <form className="mt-8 space-y-5">
          <label
            className="block text-sm font-medium text-[#2D3542]"
            style={{ fontFamily: '"DM Sans", system-ui, sans-serif' }}
          >
            Email address
            <input
              type="email"
              required
              className="mt-2 w-full rounded-xl border border-[#D9E2EE] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#427AB5]"
              placeholder="you@school.edu"
            />
          </label>

          <label
            className="block text-sm font-medium text-[#2D3542]"
            style={{ fontFamily: '"DM Sans", system-ui, sans-serif' }}
          >
            Password
            <input
              type="password"
              required
              className="mt-2 w-full rounded-xl border border-[#D9E2EE] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#427AB5]"
              placeholder="Enter your password"
            />
          </label>

          <div
            className="flex items-center justify-between text-sm"
            style={{ fontFamily: '"DM Sans", system-ui, sans-serif' }}
          >
            <label className="flex items-center gap-2 text-[#677588]">
              <input type="checkbox" className="h-4 w-4 accent-[#427AB5]" />
              Remember me
            </label>
            <Link
              href="#"
              className="font-medium text-[#427AB5] hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl px-5 py-3.5 text-sm font-semibold tracking-[0.08em] text-white uppercase transition-all hover:brightness-105"
            style={{
              fontFamily: '"DM Sans", system-ui, sans-serif',
              background: "linear-gradient(135deg, #5B9BD5, #3A5F9F)",
              boxShadow: "0 14px 20px rgba(66, 122, 181, 0.35)",
            }}
          >
            Sign In
          </button>
        </form>

        <div
          className="mt-8 flex flex-wrap items-center gap-3 text-xs text-[#7B8799]"
          style={{ fontFamily: '"DM Sans", system-ui, sans-serif' }}
        >
          <Link href="/privacy-policy" className="hover:text-[#427AB5]">
            Privacy Policy
          </Link>
          <span>•</span>
          <Link href="/terms-of-service" className="hover:text-[#427AB5]">
            Terms of Service
          </Link>
        </div>
      </article>
    </section>
  );
}
