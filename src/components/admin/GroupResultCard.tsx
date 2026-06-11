"use client";

import { useActionState, useState } from "react";
import { saveGroupResult } from "@/lib/actions/results";
import type { SaveState } from "@/lib/actions/predictions";

type Team = { id: string; name: string };

type Props = {
  group: { id: string; name: string; teams: Team[] };
  initialFirst: string | null;
  initialSecond: string | null;
};

export function GroupResultCard({ group, initialFirst, initialSecond }: Props) {
  const [first, setFirst] = useState(initialFirst ?? "");
  const [second, setSecond] = useState(initialSecond ?? "");
  const [state, formAction, pending] = useActionState<SaveState, FormData>(
    saveGroupResult,
    undefined,
  );

  const hasResult = Boolean(initialFirst && initialSecond);
  const selectClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200";

  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold text-slate-900">{group.name}</h3>
        {hasResult && (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
            Result set
          </span>
        )}
      </div>

      <form action={formAction} className="space-y-3">
        <input type="hidden" name="groupId" value={group.id} />
        <input type="hidden" name="firstTeamId" value={first} />
        <input type="hidden" name="secondTeamId" value={second} />

        <label className="block text-sm">
          <span className="mb-1 block text-slate-500">1st place</span>
          <select
            value={first}
            onChange={(e) => setFirst(e.target.value)}
            className={selectClass}
          >
            <option value="">Select team…</option>
            {group.teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm">
          <span className="mb-1 block text-slate-500">2nd place</span>
          <select
            value={second}
            onChange={(e) => setSecond(e.target.value)}
            className={selectClass}
          >
            <option value="">Select team…</option>
            {group.teams
              .filter((t) => t.id !== first)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
          </select>
        </label>

        <div className="flex items-center justify-between gap-2">
          <button
            type="submit"
            disabled={pending || !first || !second || first === second}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save result"}
          </button>
          {state?.ok && (
            <span className="text-sm font-medium text-emerald-600">Saved ✓</span>
          )}
          {state?.error && (
            <span className="text-sm font-medium text-red-600">{state.error}</span>
          )}
        </div>
      </form>
    </div>
  );
}
