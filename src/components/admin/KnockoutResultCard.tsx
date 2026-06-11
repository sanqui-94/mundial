"use client";

import { useActionState, useState } from "react";
import { saveKnockoutResult } from "@/lib/actions/results";
import type { SaveState } from "@/lib/actions/predictions";

type Team = { id: string; name: string };

type Props = {
  match: { id: string; label: string };
  homeTeam: Team;
  awayTeam: Team;
  initialWinner: string | null;
};

export function KnockoutResultCard({ match, homeTeam, awayTeam, initialWinner }: Props) {
  const [winner, setWinner] = useState(initialWinner ?? "");
  const [state, formAction, pending] = useActionState<SaveState, FormData>(
    saveKnockoutResult,
    undefined,
  );

  const buttonClass = (selected: boolean) =>
    `w-full rounded-lg border px-3 py-2 text-left text-sm transition ${
      selected
        ? "border-emerald-500 bg-emerald-50 font-semibold text-emerald-800"
        : "border-slate-300 text-slate-700 hover:border-slate-400"
    }`;

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400">{match.label}</span>
        {initialWinner && (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
            Result set
          </span>
        )}
      </div>

      <form action={formAction} className="space-y-2">
        <input type="hidden" name="matchId" value={match.id} />
        <input type="hidden" name="winnerTeamId" value={winner} />

        <button
          type="button"
          onClick={() => setWinner(homeTeam.id)}
          className={buttonClass(winner === homeTeam.id)}
        >
          {homeTeam.name}
        </button>
        <button
          type="button"
          onClick={() => setWinner(awayTeam.id)}
          className={buttonClass(winner === awayTeam.id)}
        >
          {awayTeam.name}
        </button>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="submit"
            disabled={pending || !winner || winner === initialWinner}
            className="rounded-lg bg-slate-900 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save result"}
          </button>
          {state?.ok && <span className="text-sm font-medium text-emerald-600">Saved ✓</span>}
          {state?.error && <span className="text-sm font-medium text-red-600">{state.error}</span>}
        </div>
      </form>
    </div>
  );
}
