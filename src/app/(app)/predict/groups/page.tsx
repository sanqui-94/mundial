import { requireUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { isLocked } from "@/lib/lock";
import { GroupCard } from "@/components/predict/GroupCard";

export const dynamic = "force-dynamic";

export default async function GroupsPredictPage() {
  const user = await requireUser();

  const [groups, predictions] = await Promise.all([
    prisma.group.findMany({
      orderBy: { code: "asc" },
      include: { teams: { orderBy: { name: "asc" } } },
    }),
    prisma.groupPrediction.findMany({ where: { userId: user.id } }),
  ]);

  const byGroup = new Map(predictions.map((p) => [p.groupId, p]));
  const completed = groups.filter((g) => byGroup.has(g.id)).length;

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Group predictions</h1>
          <p className="text-sm text-slate-500">
            Pick who finishes 1st and 2nd in each group.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600">
          {completed}/{groups.length} done
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((group) => {
          const pred = byGroup.get(group.id);
          return (
            <GroupCard
              key={group.id}
              group={{ id: group.id, name: group.name, teams: group.teams }}
              locked={isLocked(group.lockedAt)}
              initialFirst={pred?.firstTeamId ?? null}
              initialSecond={pred?.secondTeamId ?? null}
            />
          );
        })}
      </div>
    </main>
  );
}
