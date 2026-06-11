import { requireUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { isLocked, isMatchOpen } from "@/lib/lock";
import { ROUND_ORDER, ROUND_LABELS } from "@/lib/rounds";
import { KnockoutMatchCard } from "@/components/predict/KnockoutMatchCard";

export const dynamic = "force-dynamic";

export default async function KnockoutPredictPage() {
  const user = await requireUser();

  const [matches, predictions] = await Promise.all([
    prisma.knockoutMatch.findMany({
      orderBy: { ordering: "asc" },
      include: { homeTeam: true, awayTeam: true },
    }),
    prisma.knockoutPrediction.findMany({ where: { userId: user.id } }),
  ]);

  const pickByMatch = new Map(predictions.map((p) => [p.knockoutMatchId, p.winnerTeamId]));
  const openMatches = matches.filter((m) => isMatchOpen(m));
  const done = openMatches.filter((m) => pickByMatch.has(m.id)).length;

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Knockout predictions</h1>
          <p className="text-sm text-slate-500">
            Pick the winner of each match. Later rounds unlock as matchups are known.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600">
          {done}/{openMatches.length} open picks done
        </span>
      </div>

      {ROUND_ORDER.map((round) => {
        const roundMatches = matches.filter((m) => m.round === round);
        if (roundMatches.length === 0) return null;
        return (
          <section key={round} className="mb-8">
            <h2 className="mb-3 text-lg font-semibold text-slate-900">
              {ROUND_LABELS[round]}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {roundMatches.map((match) =>
                match.homeTeam && match.awayTeam ? (
                  <KnockoutMatchCard
                    key={match.id}
                    match={{ id: match.id, label: match.label }}
                    homeTeam={match.homeTeam}
                    awayTeam={match.awayTeam}
                    open={isMatchOpen(match)}
                    locked={isLocked(match.lockedAt)}
                    initialWinner={pickByMatch.get(match.id) ?? null}
                  />
                ) : (
                  <div
                    key={match.id}
                    className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200"
                  >
                    <span className="text-xs font-medium text-slate-400">
                      {match.label}
                    </span>
                    <div className="mt-2 space-y-2 text-sm text-slate-400">
                      <div className="rounded-lg border border-dashed border-slate-300 px-3 py-2">
                        {match.slotHome}
                      </div>
                      <div className="rounded-lg border border-dashed border-slate-300 px-3 py-2">
                        {match.slotAway}
                      </div>
                    </div>
                  </div>
                ),
              )}
            </div>
          </section>
        );
      })}
    </main>
  );
}
