"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-helpers";
import type { SaveState } from "@/lib/actions/predictions";

const GroupResultSchema = z.object({
  groupId: z.string().min(1),
  firstTeamId: z.string().min(1, "Pick the 1st place team"),
  secondTeamId: z.string().min(1, "Pick the 2nd place team"),
});

export async function saveGroupResult(
  _prev: SaveState,
  formData: FormData,
): Promise<SaveState> {
  await requireAdmin();

  const parsed = GroupResultSchema.safeParse({
    groupId: formData.get("groupId"),
    firstTeamId: formData.get("firstTeamId"),
    secondTeamId: formData.get("secondTeamId"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Pick both 1st and 2nd" };
  }

  const { groupId, firstTeamId, secondTeamId } = parsed.data;
  if (firstTeamId === secondTeamId) {
    return { error: "1st and 2nd must be different teams" };
  }

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: { teams: { select: { id: true } } },
  });
  if (!group) return { error: "Group not found" };

  const teamIds = new Set(group.teams.map((t) => t.id));
  if (!teamIds.has(firstTeamId) || !teamIds.has(secondTeamId)) {
    return { error: "Those teams aren't in this group" };
  }

  await prisma.groupResult.upsert({
    where: { groupId },
    update: { firstTeamId, secondTeamId },
    create: { groupId, firstTeamId, secondTeamId },
  });

  revalidatePath("/admin/results/groups");
  revalidatePath("/leaderboard");
  return { ok: true };
}

const isoDate = z
  .string()
  .transform((s) => (s.trim() === "" ? null : new Date(s)))
  .refine((d) => d === null || !Number.isNaN(d.getTime()), "Invalid date");

const AssignMatchSchema = z.object({
  matchId: z.string().min(1),
  homeTeamId: z.string().min(1, "Pick the home team"),
  awayTeamId: z.string().min(1, "Pick the away team"),
  opensAt: isoDate,
  lockedAt: isoDate,
});

export async function assignKnockoutMatch(
  _prev: SaveState,
  formData: FormData,
): Promise<SaveState> {
  await requireAdmin();

  const parsed = AssignMatchSchema.safeParse({
    matchId: formData.get("matchId"),
    homeTeamId: formData.get("homeTeamId"),
    awayTeamId: formData.get("awayTeamId"),
    opensAt: formData.get("opensAt"),
    lockedAt: formData.get("lockedAt"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid match data" };
  }

  const { matchId, homeTeamId, awayTeamId, opensAt, lockedAt } = parsed.data;
  if (homeTeamId === awayTeamId) {
    return { error: "Home and away must be different teams" };
  }

  const [match, teamCount] = await Promise.all([
    prisma.knockoutMatch.findUnique({ where: { id: matchId } }),
    prisma.team.count({ where: { id: { in: [homeTeamId, awayTeamId] } } }),
  ]);
  if (!match) return { error: "Match not found" };
  if (teamCount !== 2) return { error: "Unknown team" };

  await prisma.$transaction([
    prisma.knockoutMatch.update({
      where: { id: matchId },
      data: { homeTeamId, awayTeamId, opensAt, lockedAt },
    }),
    // Drop picks that referenced a team no longer in this matchup so users can re-pick.
    prisma.knockoutPrediction.deleteMany({
      where: { knockoutMatchId: matchId, winnerTeamId: { notIn: [homeTeamId, awayTeamId] } },
    }),
  ]);

  revalidatePath("/admin/knockout");
  revalidatePath("/predict/knockout");
  return { ok: true };
}

const KnockoutResultSchema = z.object({
  matchId: z.string().min(1),
  winnerTeamId: z.string().min(1, "Pick the winner"),
});

export async function saveKnockoutResult(
  _prev: SaveState,
  formData: FormData,
): Promise<SaveState> {
  await requireAdmin();

  const parsed = KnockoutResultSchema.safeParse({
    matchId: formData.get("matchId"),
    winnerTeamId: formData.get("winnerTeamId"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Pick the winner" };
  }

  const { matchId, winnerTeamId } = parsed.data;

  const match = await prisma.knockoutMatch.findUnique({ where: { id: matchId } });
  if (!match) return { error: "Match not found" };
  if (!match.homeTeamId || !match.awayTeamId) {
    return { error: "Assign both teams before setting a result" };
  }
  if (winnerTeamId !== match.homeTeamId && winnerTeamId !== match.awayTeamId) {
    return { error: "That team isn't playing this match" };
  }

  await prisma.knockoutResult.upsert({
    where: { knockoutMatchId: matchId },
    update: { winnerTeamId },
    create: { knockoutMatchId: matchId, winnerTeamId },
  });

  revalidatePath("/admin/results/knockout");
  revalidatePath("/leaderboard");
  return { ok: true };
}

const GlobalResultSchema = z.object({
  questionId: z.string().min(1),
  answerText: z.string().trim().min(1, "Enter the answer"),
});

export async function saveGlobalResult(
  _prev: SaveState,
  formData: FormData,
): Promise<SaveState> {
  await requireAdmin();

  const parsed = GlobalResultSchema.safeParse({
    questionId: formData.get("questionId"),
    answerText: formData.get("answerText"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter the answer" };
  }

  const { questionId, answerText } = parsed.data;

  const question = await prisma.globalQuestion.findUnique({ where: { id: questionId } });
  if (!question) return { error: "Question not found" };
  if (question.answerType === "number" && !/^\d+$/.test(answerText)) {
    return { error: "Enter a whole number" };
  }

  await prisma.globalResult.upsert({
    where: { globalQuestionId: questionId },
    update: { answerText },
    create: { globalQuestionId: questionId, answerText },
  });

  revalidatePath("/admin/results/globals");
  revalidatePath("/leaderboard");
  return { ok: true };
}
