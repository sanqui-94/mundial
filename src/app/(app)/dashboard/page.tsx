import Link from "next/link";
import { requireUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();

  const [groupCount, groupsDone, assignedMatches, koDone, questionCount, globalsDone] =
    await Promise.all([
      prisma.group.count(),
      prisma.groupPrediction.count({ where: { userId: user.id } }),
      prisma.knockoutMatch.count({
        where: { homeTeamId: { not: null }, awayTeamId: { not: null } },
      }),
      prisma.knockoutPrediction.count({ where: { userId: user.id } }),
      prisma.globalQuestion.count(),
      prisma.globalPrediction.count({ where: { userId: user.id } }),
    ]);

  const sections = [
    {
      href: "/predict/groups",
      title: "Group stage",
      subtitle: "Pick 1st & 2nd per group",
      done: groupsDone,
      total: groupCount,
    },
    {
      href: "/predict/knockout",
      title: "Knockouts",
      subtitle: assignedMatches === 0 ? "No matchups known yet" : "Pick winners round by round",
      done: koDone,
      total: assignedMatches,
    },
    {
      href: "/predict/globals",
      title: "Global questions",
      subtitle: "Top scorer, penalties & more",
      done: globalsDone,
      total: questionCount,
    },
  ];

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold text-slate-900">
        Hi, {user.name?.split(" ")[0] ?? "there"} 👋
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Fill in your predictions before each section locks.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {sections.map((s) => {
          const complete = s.total > 0 && s.done >= s.total;
          return (
            <Link
              key={s.href}
              href={s.href}
              className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition hover:ring-emerald-300"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900">{s.title}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    complete
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {s.total === 0 ? "—" : `${s.done}/${s.total}`}
                </span>
              </div>
              <div className="mt-1 text-sm text-slate-500">{s.subtitle}</div>
            </Link>
          );
        })}
      </div>

      <Link
        href="/leaderboard"
        className="mt-3 block rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition hover:ring-emerald-300"
      >
        <div className="font-semibold text-slate-900">Leaderboard 🏆</div>
        <div className="text-sm text-slate-500">See who&apos;s winning the pool</div>
      </Link>

      {user.isAdmin && (
        <Link
          href="/admin"
          className="mt-6 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
        >
          Admin panel
        </Link>
      )}
    </main>
  );
}
