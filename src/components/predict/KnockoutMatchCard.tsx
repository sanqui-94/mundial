"use client";

import { useActionState, useState } from "react";
import { saveKnockoutPrediction, type SaveState } from "@/lib/actions/predictions";

type Team = { id: string; name: string; flagUrl: string | null };

type Props = {
  match: { id: string; label: string };
  homeTeam: Team;
  awayTeam: Team;
  open: boolean;
  locked: boolean;
  initialWinner: string | null;
};

function TeamButton({
  team,
  selected,
  disabled,
  onClick,
}: {
  team: Team;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition ${
        selected
          ? "border-emerald-500 bg-emerald-50 font-semibold text-emerald-800"
          : "border-slate-300 text-slate-700 hover:border-slate-400"
      } disabled:cursor-not-allowed disabled:opacity-60`}
    >
      {team.flagUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={team.flagUrl}
          alt=""
          width={20}
          height={14}
          className="rounded-sm ring-1 ring-slate-200"
        />
      )}
      <span>{team.name}</span>
      {selected && <span className="ml-auto text-emerald-600">✓</span>}
    </button>
  );
}

export function KnockoutMatchCard({
  match,
  homeTeam,
  awayTeam,
  open,
  locked,
  initialWinner,
}: Props) {
  const [winner, setWinner] = useState(initialWinner ?? "");
  const [state, formAction, pending] = useActionState<SaveState, FormData>(
    saveKnockoutPrediction,
    undefined,
  );

  const readOnly = locked || !open;

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400">{match.label}</span>
        {locked ? (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
            🔒 Locked
          </span>
        ) : !open ? (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-600">
            Not open yet
          </span>
        ) : null}
      </div>

      <form action={formAction} className="space-y-2">
        <input type="hidden" name="matchId" value={match.id} />
        <input type="hidden" name="winnerTeamId" value={winner} />

        <TeamButton
          team={homeTeam}
          selected={winner === homeTeam.id}
          disabled={readOnly}
          onClick={() => setWinner(homeTeam.id)}
        />
        <TeamButton
          team={awayTeam}
          selected={winner === awayTeam.id}
          disabled={readOnly}
          onClick={() => setWinner(awayTeam.id)}
        />

        {!readOnly && (
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="submit"
              disabled={pending || !winner || winner === initialWinner}
              className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending ? "Saving…" : "Save"}
            </button>
            {state?.ok && (
              <span className="text-sm font-medium text-emerald-600">Saved ✓</span>
            )}
            {state?.error && (
              <span className="text-sm font-medium text-red-600">{state.error}</span>
            )}
          </div>
        )}
      </form>
    </div>
  );
}
