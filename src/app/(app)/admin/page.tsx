import Link from "next/link";
import { requireAdmin } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin();

  const [
    groupCount,
    groupResults,
    matchCount,
    assignedMatches,
    knockoutResults,
    questionCount,
    globalResults,
    userCount,
  ] = await Promise.all([
    prisma.group.count(),
    prisma.groupResult.count(),
    prisma.knockoutMatch.count(),
    prisma.knockoutMatch.count({ where: { homeTeamId: { not: null }, awayTeamId: { not: null } } }),
    prisma.knockoutResult.count(),
    prisma.globalQuestion.count(),
    prisma.globalResult.count(),
    prisma.user.count(),
  ]);

  const tiles = [
    {
      href: "/admin/results/groups",
      title: "Group results",
      status: `${groupResults}/${groupCount} set`,
    },
    {
      href: "/admin/knockout",
      title: "Knockout matches",
      status: `${assignedMatches}/${matchCount} assigned`,
    },
    {
      href: "/admin/results/knockout",
      title: "Knockout results",
      status: `${knockoutResults}/${assignedMatches} set`,
    },
    {
      href: "/admin/results/globals",
      title: "Global results",
      status: `${globalResults}/${questionCount} set`,
    },
    {
      href: "/admin/lock-dates",
      title: "Lock dates",
      status: "Groups & global questions",
    },
  ];

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Admin panel</h1>
        <p className="text-sm text-slate-500">{userCount} players registered.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {tiles.map((tile) => (
          <Link
            key={tile.href}
            href={tile.href}
            className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition hover:ring-emerald-300"
          >
            <div className="font-semibold text-slate-900">{tile.title}</div>
            <div className="text-sm text-slate-500">{tile.status}</div>
          </Link>
        ))}
      </div>
    </main>
  );
}
