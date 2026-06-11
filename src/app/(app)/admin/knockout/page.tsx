import { requireAdmin } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { ROUND_ORDER, ROUND_LABELS } from "@/lib/rounds";
import { KnockoutAssignCard } from "@/components/admin/KnockoutAssignCard";

export const dynamic = "force-dynamic";

export default async function AdminKnockoutPage() {
  await requireAdmin();

  const [matches, teams] = await Promise.all([
    prisma.knockoutMatch.findMany({ orderBy: { ordering: "asc" } }),
    prisma.team.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  const assigned = matches.filter((m) => m.homeTeamId && m.awayTeamId).length;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Knockout matches <span className="text-sm font-normal text-slate-400">(admin)</span>
          </h1>
          <p className="text-sm text-slate-500">
            Assign real teams and open/lock times as matchups become known.
            Changing teams clears picks for teams no longer playing.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600">
          {assigned}/{matches.length} assigned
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
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {roundMatches.map((match) => (
                <KnockoutAssignCard
                  key={match.id}
                  match={{
                    id: match.id,
                    label: match.label,
                    slotHome: match.slotHome,
                    slotAway: match.slotAway,
                    homeTeamId: match.homeTeamId,
                    awayTeamId: match.awayTeamId,
                    opensAt: match.opensAt?.toISOString() ?? null,
                    lockedAt: match.lockedAt?.toISOString() ?? null,
                  }}
                  teams={teams}
                />
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
