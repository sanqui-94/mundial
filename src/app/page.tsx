import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

export default async function Home() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-slate-900 to-slate-800 px-4 text-center">
      <h1 className="text-4xl font-bold text-white sm:text-5xl">Mundial Predictor</h1>
      <p className="mt-3 max-w-md text-slate-300">
        Predict the World Cup 2026 — groups, knockouts, and the big questions.
        Compete with friends on the leaderboard.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/login"
          className="rounded-lg bg-emerald-600 px-6 py-2.5 font-semibold text-white transition hover:bg-emerald-500"
        >
          Log in
        </Link>
        <Link
          href="/register"
          className="rounded-lg bg-white/10 px-6 py-2.5 font-semibold text-white ring-1 ring-white/30 transition hover:bg-white/20"
        >
          Sign up
        </Link>
      </div>
    </main>
  );
}
