import { requireUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { isLocked } from "@/lib/lock";
import { GlobalQuestionCard } from "@/components/predict/GlobalQuestionCard";

export const dynamic = "force-dynamic";

export default async function GlobalsPredictPage() {
  const user = await requireUser();

  const [questions, predictions] = await Promise.all([
    prisma.globalQuestion.findMany({ orderBy: { slug: "asc" } }),
    prisma.globalPrediction.findMany({ where: { userId: user.id } }),
  ]);

  const byQuestion = new Map(predictions.map((p) => [p.globalQuestionId, p.answerText]));
  const done = questions.filter((q) => byQuestion.has(q.id)).length;

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Global questions</h1>
          <p className="text-sm text-slate-500">
            Tournament-wide predictions. Exact answer = 3 pts; numbers within ±1 = 1 pt.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600">
          {done}/{questions.length} done
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {questions.map((q) => (
          <GlobalQuestionCard
            key={q.id}
            question={{ id: q.id, label: q.label, answerType: q.answerType }}
            locked={isLocked(q.lockedAt)}
            initialAnswer={byQuestion.get(q.id) ?? null}
          />
        ))}
      </div>
    </main>
  );
}
