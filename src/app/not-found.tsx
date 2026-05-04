import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-zinc-50 px-4">
      <span className="text-6xl font-black text-zinc-200">404</span>
      <h1 className="text-xl font-semibold text-zinc-800">Page not found</h1>
      <p className="text-sm text-zinc-500">
          ${`The page you're looking for doesn't exist.`}
      </p>
      <Link
        href="/"
        className="mt-2 text-sm font-medium text-blue-600 hover:underline"
      >
        Go home
      </Link>
    </div>
  );
}
