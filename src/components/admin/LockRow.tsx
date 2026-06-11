"use client";

import { useActionState, useEffect, useState } from "react";
import { setLockDate } from "@/lib/actions/locks";
import type { SaveState } from "@/lib/actions/predictions";

type Props = {
  targetType: "group" | "all-groups" | "question";
  targetId?: string;
  label: string;
  initialIso: string | null;
};

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

export function LockRow({ targetType, targetId = "", label, initialIso }: Props) {
  const [value, setValue] = useState("");
  const [state, formAction, pending] = useActionState<SaveState, FormData>(
    setLockDate,
    undefined,
  );

  // datetime-local values depend on the browser timezone, so set them after mount.
  useEffect(() => {
    setValue(toLocalInput(initialIso));
  }, [initialIso]);

  return (
    <form
      action={formAction}
      className="flex flex-wrap items-center gap-3 px-4 py-3"
    >
      <input type="hidden" name="targetType" value={targetType} />
      <input type="hidden" name="targetId" value={targetId} />
      <input
        type="hidden"
        name="lockedAt"
        value={value ? new Date(value).toISOString() : ""}
      />

      <span
        className={`min-w-32 flex-1 text-sm ${
          targetType === "all-groups" ? "font-semibold text-slate-900" : "text-slate-700"
        }`}
      >
        {label}
      </span>

      <input
        type="datetime-local"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
      />

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "Saving…" : "Save"}
      </button>

      <span className="w-14 text-sm">
        {state?.ok && <span className="font-medium text-emerald-600">Saved ✓</span>}
        {state?.error && <span className="font-medium text-red-600">{state.error}</span>}
      </span>
    </form>
  );
}
