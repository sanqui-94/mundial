"use client";

import { useActionState, useEffect, useState } from "react";
import { assignKnockoutMatch } from "@/lib/actions/results";
import type { SaveState } from "@/lib/actions/predictions";

export type TeamOption = { id: string; name: string };

type Props = {
  match: {
    id: string;
    label: string;
    slotHome: string;
    slotAway: string;
    homeTeamId: string | null;
    awayTeamId: string | null;
    opensAt: string | null; // ISO
    lockedAt: string | null; // ISO
  };
  teams: TeamOption[];
};

/** Format an ISO date as a `datetime-local` value in the browser's timezone. */
function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

function toIso(local: string): string {
  return local ? new Date(local).toISOString() : "";
}

export function KnockoutAssignCard({ match, teams }: Props) {
  const [home, setHome] = useState(match.homeTeamId ?? "");
  const [away, setAway] = useState(match.awayTeamId ?? "");
  const [opens, setOpens] = useState("");
  const [locks, setLocks] = useState("");
  const [state, formAction, pending] = useActionState<SaveState, FormData>(
    assignKnockoutMatch,
    undefined,
  );

  // datetime-local values depend on the browser timezone, so set them after mount.
  useEffect(() => {
    setOpens(toLocalInput(match.opensAt));
    setLocks(toLocalInput(match.lockedAt));
  }, [match.opensAt, match.lockedAt]);

  const selectClass =
    "w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200";

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400">{match.label}</span>
        {match.homeTeamId && match.awayTeamId && (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
            Assigned
          </span>
        )}
      </div>

      <form action={formAction} className="space-y-2">
        <input type="hidden" name="matchId" value={match.id} />
        <input type="hidden" name="homeTeamId" value={home} />
        <input type="hidden" name="awayTeamId" value={away} />
        <input type="hidden" name="opensAt" value={toIso(opens)} />
        <input type="hidden" name="lockedAt" value={toIso(locks)} />

        <label className="block text-sm">
          <span className="mb-0.5 block text-xs text-slate-500">
            Home · slot {match.slotHome}
          </span>
          <select value={home} onChange={(e) => setHome(e.target.value)} className={selectClass}>
            <option value="">Select team…</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm">
          <span className="mb-0.5 block text-xs text-slate-500">
            Away · slot {match.slotAway}
          </span>
          <select value={away} onChange={(e) => setAway(e.target.value)} className={selectClass}>
            <option value="">Select team…</option>
            {teams
              .filter((t) => t.id !== home)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block text-sm">
            <span className="mb-0.5 block text-xs text-slate-500">Opens at</span>
            <input
              type="datetime-local"
              value={opens}
              onChange={(e) => setOpens(e.target.value)}
              className={selectClass}
            />
          </label>
          <label className="block text-sm">
            <span className="mb-0.5 block text-xs text-slate-500">Locks at</span>
            <input
              type="datetime-local"
              value={locks}
              onChange={(e) => setLocks(e.target.value)}
              className={selectClass}
            />
          </label>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="submit"
            disabled={pending || !home || !away || home === away}
            className="rounded-lg bg-slate-900 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save match"}
          </button>
          {state?.ok && <span className="text-sm font-medium text-emerald-600">Saved ✓</span>}
          {state?.error && <span className="text-sm font-medium text-red-600">{state.error}</span>}
        </div>
      </form>
    </div>
  );
}
