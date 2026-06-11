import { requireUser } from "@/lib/auth-helpers";
import { getLeaderboard } from "@/lib/scoring";

export const dynamic = "force-dynamic";

function formatPoints(points: number) {
  return Number.isInteger(points) ? String(points) : points.toFixed(1);
}

export default async function LeaderboardPage() {
  const user = await requireUser();
  const rows = await getLeaderboard();

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Leaderboard</h1>
        <p className="text-sm text-slate-500">
          Points update as results come in. Picks stay secret.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400">
              <th className="px-4 py-3 font-medium">#</th>
              <th className="px-4 py-3 font-medium">Player</th>
              <th className="px-4 py-3 text-right font-medium">Groups</th>
              <th className="px-4 py-3 text-right font-medium">Knockouts</th>
              <th className="px-4 py-3 text-right font-medium">Globals</th>
              <th className="px-4 py-3 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr
                key={row.userId}
                className={`${i > 0 ? "border-t border-slate-100" : ""} ${
                  row.userId === user.id ? "bg-emerald-50" : ""
                }`}
              >
                <td className="px-4 py-3 text-right font-semibold text-slate-400">{i + 1}</td>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {row.name}
                  {row.userId === user.id && (
                    <span className="ml-2 text-xs font-normal text-emerald-600">you</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                  {formatPoints(row.groupPoints)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                  {formatPoints(row.knockoutPoints)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                  {formatPoints(row.globalPoints)}
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                  {formatPoints(row.points)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
