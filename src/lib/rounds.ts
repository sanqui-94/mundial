import type { KnockoutRound } from "@prisma/client";

export const ROUND_ORDER: KnockoutRound[] = ["R32", "R16", "QF", "SF", "F"];

export const ROUND_LABELS: Record<KnockoutRound, string> = {
  R32: "Round of 32",
  R16: "Round of 16",
  QF: "Quarter-finals",
  SF: "Semi-finals",
  F: "Final",
};
