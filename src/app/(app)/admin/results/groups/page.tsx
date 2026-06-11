import { requireAdmin } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { GroupResultCard } from "@/components/admin/GroupResultCard";

export const dynamic = "force-dynamic";

export default async function AdminGroupResultsPage() {
  await requireAdmin();

  const groups = await prisma.group.findMany({
    orderBy: { code: "asc" },
    include: {
      teams: { orderBy: { name: "asc" }, select: { id: true, name: true } },
      result: true,
    },
  });

  const done = groups.filter((g) => g.result).length;

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Group results <span className="text-sm font-normal text-slate-400">(admin)</span>
          </h1>
          <p className="text-sm text-slate-500">
            Set the real 1st and 2nd place per group. Saving updates the leaderboard.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600">
          {done}/{groups.length} set
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((group) => (
          <GroupResultCard
            key={group.id}
            group={{ id: group.id, name: group.name, teams: group.teams }}
            initialFirst={group.result?.firstTeamId ?? null}
            initialSecond={group.result?.secondTeamId ?? null}
          />
        ))}
      </div>
    </main>
  );
}
