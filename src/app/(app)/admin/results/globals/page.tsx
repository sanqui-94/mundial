import { requireAdmin } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";
import { GlobalQuestionCard } from "@/components/predict/GlobalQuestionCard";

export const dynamic = "force-dynamic";

export default async function AdminGlobalResultsPage() {
  await requireAdmin();

  const questions = await prisma.globalQuestion.findMany({
    orderBy: { slug: "asc" },
    include: { result: true },
  });

  const done = questions.filter((q) => q.result).length;

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Global results <span className="text-sm font-normal text-slate-400">(admin)</span>
          </h1>
          <p className="text-sm text-slate-500">
            Set the real answer per question. Player answers match ignoring case and accents.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600">
          {done}/{questions.length} set
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {questions.map((q) => (
          <GlobalQuestionCard
            key={q.id}
            question={{ id: q.id, label: q.label, answerType: q.answerType }}
            locked={false}
            initialAnswer={q.result?.answerText ?? null}
            admin
          />
        ))}
      </div>
    </main>
  );
}
