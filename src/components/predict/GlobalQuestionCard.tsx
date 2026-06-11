"use client";

import { useActionState, useState } from "react";
import { saveGlobalPrediction, type SaveState } from "@/lib/actions/predictions";
import { saveGlobalResult } from "@/lib/actions/results";

type Props = {
  question: { id: string; label: string; answerType: "player" | "number" };
  locked: boolean;
  initialAnswer: string | null;
  admin?: boolean;
};

export function GlobalQuestionCard({ question, locked, initialAnswer, admin = false }: Props) {
  const [answer, setAnswer] = useState(initialAnswer ?? "");
  const [state, formAction, pending] = useActionState<SaveState, FormData>(
    admin ? saveGlobalResult : saveGlobalPrediction,
    undefined,
  );

  const readOnly = !admin && locked;

  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="font-semibold text-slate-900">{question.label}</h3>
        {readOnly && (
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
            🔒 Locked
          </span>
        )}
        {admin && initialAnswer && (
          <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
            Result set
          </span>
        )}
      </div>

      {readOnly ? (
        <p className="text-sm">
          <span className="text-slate-500">Your answer: </span>
          <span className="font-medium text-slate-900">{initialAnswer ?? "—"}</span>
        </p>
      ) : (
        <form action={formAction} className="space-y-3">
          <input type="hidden" name="questionId" value={question.id} />
          <input
            type={question.answerType === "number" ? "number" : "text"}
            name="answerText"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            min={question.answerType === "number" ? 0 : undefined}
            step={question.answerType === "number" ? 1 : undefined}
            placeholder={question.answerType === "number" ? "e.g. 23" : "Player name…"}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
          />
          <div className="flex items-center justify-between gap-2">
            <button
              type="submit"
              disabled={pending || !answer.trim()}
              className={`rounded-lg px-4 py-2 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                admin ? "bg-slate-900 hover:bg-slate-700" : "bg-emerald-600 hover:bg-emerald-500"
              }`}
            >
              {pending ? "Saving…" : admin ? "Save result" : "Save"}
            </button>
            {state?.ok && <span className="text-sm font-medium text-emerald-600">Saved ✓</span>}
            {state?.error && <span className="text-sm font-medium text-red-600">{state.error}</span>}
          </div>
        </form>
      )}
    </div>
  );
}
