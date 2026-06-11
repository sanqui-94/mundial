import { prisma } from "@/lib/prisma";
import type { AnswerType } from "@prisma/client";

// Group scoring: both positions exact = 3; one position exact, or the right
// two qualifiers in swapped order = 1.5; otherwise 0. (Computed on read —
// no stored points.)
type Picks = { firstTeamId: string; secondTeamId: string };

export function scoreGroupPrediction(prediction: Picks, result: Picks): number {
  const firstExact = prediction.firstTeamId === result.firstTeamId;
  const secondExact = prediction.secondTeamId === result.secondTeamId;

  if (firstExact && secondExact) return 3;
  if (firstExact || secondExact) return 1.5;

  const swapped =
    prediction.firstTeamId === result.secondTeamId &&
    prediction.secondTeamId === result.firstTeamId;
  return swapped ? 1.5 : 0;
}

// Knockout scoring: correct winner = 2.
export const KNOCKOUT_WINNER_POINTS = 2;

// Global scoring: player exact (case/accent-insensitive) = 3;
// number exact = 3, within ±1 = 1.
function normalize(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export function scoreGlobalPrediction(
  answerType: AnswerType,
  prediction: string,
  result: string,
): number {
  if (answerType === "number") {
    const pred = Number(prediction);
    const actual = Number(result);
    if (Number.isNaN(pred) || Number.isNaN(actual)) return 0;
    if (pred === actual) return 3;
    return Math.abs(pred - actual) <= 1 ? 1 : 0;
  }
  return normalize(prediction) === normalize(result) ? 3 : 0;
}

export type LeaderboardRow = {
  userId: string;
  name: string;
  groupPoints: number;
  knockoutPoints: number;
  globalPoints: number;
  points: number;
};

export async function getLeaderboard(): Promise<LeaderboardRow[]> {
  const [users, results, predictions, koResults, koPredictions, globalResults, globalPredictions] =
    await Promise.all([
      prisma.user.findMany({ select: { id: true, name: true } }),
      prisma.groupResult.findMany(),
      prisma.groupPrediction.findMany(),
      prisma.knockoutResult.findMany(),
      prisma.knockoutPrediction.findMany(),
      prisma.globalResult.findMany({ include: { globalQuestion: { select: { answerType: true } } } }),
      prisma.globalPrediction.findMany(),
    ]);

  const resultByGroup = new Map(results.map((r) => [r.groupId, r]));
  const winnerByMatch = new Map(koResults.map((r) => [r.knockoutMatchId, r.winnerTeamId]));
  const resultByQuestion = new Map(globalResults.map((r) => [r.globalQuestionId, r]));

  type Tally = { group: number; knockout: number; global: number };
  const tallies = new Map<string, Tally>();
  const add = (userId: string, key: keyof Tally, points: number) => {
    const tally = tallies.get(userId) ?? { group: 0, knockout: 0, global: 0 };
    tally[key] += points;
    tallies.set(userId, tally);
  };

  for (const pred of predictions) {
    const result = resultByGroup.get(pred.groupId);
    if (!result) continue;
    add(pred.userId, "group", scoreGroupPrediction(pred, result));
  }

  for (const pred of koPredictions) {
    if (winnerByMatch.get(pred.knockoutMatchId) === pred.winnerTeamId) {
      add(pred.userId, "knockout", KNOCKOUT_WINNER_POINTS);
    }
  }

  for (const pred of globalPredictions) {
    const result = resultByQuestion.get(pred.globalQuestionId);
    if (!result) continue;
    add(
      pred.userId,
      "global",
      scoreGlobalPrediction(result.globalQuestion.answerType, pred.answerText, result.answerText),
    );
  }

  return users
    .map((u) => {
      const tally = tallies.get(u.id) ?? { group: 0, knockout: 0, global: 0 };
      return {
        userId: u.id,
        name: u.name,
        groupPoints: tally.group,
        knockoutPoints: tally.knockout,
        globalPoints: tally.global,
        points: tally.group + tally.knockout + tally.global,
      };
    })
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
}
