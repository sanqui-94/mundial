import Link from "next/link";
import { requireAdmin } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { ROUND_ORDER, ROUND_LABELS } from "@/lib/rounds";
import { KnockoutResultCard } from "@/components/admin/KnockoutResultCard";

export const dynamic = "force-dynamic";

export default async function AdminKnockoutResultsPage() {
  await requireAdmin();

  const matches = await prisma.knockoutMatch.findMany({
    orderBy: { ordering: "asc" },
    include: {
      homeTeam: { select: { id: true, name: true } },
      awayTeam: { select: { id: true, name: true } },
      result: true,
    },
  });

  const assigned = matches.filter((m) => m.homeTeam && m.awayTeam);
  const done = assigned.filter((m) => m.result).length;

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Knockout results <span className="text-sm font-normal text-slate-400">(admin)</span>
          </h1>
          <p className="text-sm text-slate-500">
            Set the winner per match. Only matches with assigned teams appear here.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600">
          {done}/{assigned.length} set
        </span>
      </div>

      {assigned.length === 0 && (
        <p className="rounded-xl bg-white p-6 text-sm text-slate-500 ring-1 ring-slate-200">
          No matches have teams assigned yet — set them up in{" "}
          <Link href="/admin/knockout" className="font-medium text-emerald-700 hover:underline">
            Knockout matches
          </Link>
          .
        </p>
      )}

      {ROUND_ORDER.map((round) => {
        const roundMatches = assigned.filter((m) => m.round === round);
        if (roundMatches.length === 0) return null;
        return (
          <section key={round} className="mb-8">
            <h2 className="mb-3 text-lg font-semibold text-slate-900">
              {ROUND_LABELS[round]}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {roundMatches.map((match) => (
                <KnockoutResultCard
                  key={match.id}
                  match={{ id: match.id, label: match.label }}
                  homeTeam={match.homeTeam!}
                  awayTeam={match.awayTeam!}
                  initialWinner={match.result?.winnerTeamId ?? null}
                />
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
