"use client";

import { useActionState, useState } from "react";
import { saveGroupPrediction, type SaveState } from "@/lib/actions/predictions";

type Team = { id: string; name: string; flagUrl: string | null };

type Props = {
  group: { id: string; name: string; teams: Team[] };
  locked: boolean;
  initialFirst: string | null;
  initialSecond: string | null;
};

function Flag({ team }: { team: Team | undefined }) {
  if (!team) return null;
  return (
    <span className="inline-flex items-center gap-2">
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
    </span>
  );
}

export function GroupCard({ group, locked, initialFirst, initialSecond }: Props) {
  const [first, setFirst] = useState(initialFirst ?? "");
  const [second, setSecond] = useState(initialSecond ?? "");
  const [state, formAction, pending] = useActionState<SaveState, FormData>(
    saveGroupPrediction,
    undefined,
  );

  const byId = (id: string) => group.teams.find((t) => t.id === id);
  const selectClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 disabled:bg-slate-50";

  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold text-slate-900">{group.name}</h3>
        {locked && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
            🔒 Locked
          </span>
        )}
      </div>

      {locked ? (
        <dl className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-slate-500">1st</dt>
            <dd className="font-medium text-slate-900">
              {initialFirst ? <Flag team={byId(initialFirst)} /> : "—"}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-slate-500">2nd</dt>
            <dd className="font-medium text-slate-900">
              {initialSecond ? <Flag team={byId(initialSecond)} /> : "—"}
            </dd>
          </div>
        </dl>
      ) : (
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
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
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
        </form>
      )}
    </div>
  );
}
