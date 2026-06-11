import Link from "next/link";
import { requireAdmin } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { LockRow } from "@/components/admin/LockRow";

export const dynamic = "force-dynamic";

export default async function AdminLockDatesPage() {
  await requireAdmin();

  const [groups, questions] = await Promise.all([
    prisma.group.findMany({ orderBy: { code: "asc" } }),
    prisma.globalQuestion.findMany({ orderBy: { slug: "asc" } }),
  ]);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">
          Lock dates <span className="text-sm font-normal text-slate-400">(admin)</span>
        </h1>
        <p className="text-sm text-slate-500">
          Predictions close at the lock time. Leave empty to keep a target open.
          Knockout open/lock times live in{" "}
          <Link href="/admin/knockout" className="font-medium text-emerald-700 hover:underline">
            Knockout matches
          </Link>
          .
        </p>
      </div>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Groups</h2>
        <div className="divide-y divide-slate-100 rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <LockRow targetType="all-groups" label="All groups at once" initialIso={null} />
          {groups.map((g) => (
            <LockRow
              key={g.id}
              targetType="group"
              targetId={g.id}
              label={g.name}
              initialIso={g.lockedAt?.toISOString() ?? null}
            />
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Global questions</h2>
        <div className="divide-y divide-slate-100 rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          {questions.map((q) => (
            <LockRow
              key={q.id}
              targetType="question"
              targetId={q.id}
              label={q.label}
              initialIso={q.lockedAt?.toISOString() ?? null}
            />
          ))}
        </div>
      </section>
    </main>
  );
}
