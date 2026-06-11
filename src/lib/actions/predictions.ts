"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth-helpers";
import { isLocked, isMatchOpen } from "@/lib/lock";

export type SaveState = { ok?: boolean; error?: string } | undefined;

const GroupPredictionSchema = z.object({
  groupId: z.string().min(1),
  firstTeamId: z.string().min(1, "Pick a team for 1st place"),
  secondTeamId: z.string().min(1, "Pick a team for 2nd place"),
});

export async function saveGroupPrediction(
  _prev: SaveState,
  formData: FormData,
): Promise<SaveState> {
  const user = await requireUser();

  const parsed = GroupPredictionSchema.safeParse({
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

  // Load the group with its teams to validate membership + lock state server-side.
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: { teams: { select: { id: true } } },
  });
  if (!group) return { error: "Group not found" };

  if (isLocked(group.lockedAt)) {
    return { error: "This group is locked — predictions are closed" };
  }

  const teamIds = new Set(group.teams.map((t) => t.id));
  if (!teamIds.has(firstTeamId) || !teamIds.has(secondTeamId)) {
    return { error: "Those teams aren't in this group" };
  }

  await prisma.groupPrediction.upsert({
    where: { userId_groupId: { userId: user.id, groupId } },
    update: { firstTeamId, secondTeamId },
    create: { userId: user.id, groupId, firstTeamId, secondTeamId },
  });

  revalidatePath("/predict/groups");
  return { ok: true };
}

const KnockoutPredictionSchema = z.object({
  matchId: z.string().min(1),
  winnerTeamId: z.string().min(1, "Pick a winner"),
});

export async function saveKnockoutPrediction(
  _prev: SaveState,
  formData: FormData,
): Promise<SaveState> {
  const user = await requireUser();

  const parsed = KnockoutPredictionSchema.safeParse({
    matchId: formData.get("matchId"),
    winnerTeamId: formData.get("winnerTeamId"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Pick a winner" };
  }

  const { matchId, winnerTeamId } = parsed.data;

  const match = await prisma.knockoutMatch.findUnique({ where: { id: matchId } });
  if (!match) return { error: "Match not found" };

  if (!match.homeTeamId || !match.awayTeamId) {
    return { error: "Teams for this match aren't set yet" };
  }
  if (!isMatchOpen(match)) {
    return { error: "This match isn't open for predictions" };
  }
  if (winnerTeamId !== match.homeTeamId && winnerTeamId !== match.awayTeamId) {
    return { error: "That team isn't playing this match" };
  }

  await prisma.knockoutPrediction.upsert({
    where: { userId_knockoutMatchId: { userId: user.id, knockoutMatchId: matchId } },
    update: { winnerTeamId },
    create: { userId: user.id, knockoutMatchId: matchId, winnerTeamId },
  });

  revalidatePath("/predict/knockout");
  return { ok: true };
}

const GlobalPredictionSchema = z.object({
  questionId: z.string().min(1),
  answerText: z.string().trim().min(1, "Enter an answer"),
});

export async function saveGlobalPrediction(
  _prev: SaveState,
  formData: FormData,
): Promise<SaveState> {
  const user = await requireUser();

  const parsed = GlobalPredictionSchema.safeParse({
    questionId: formData.get("questionId"),
    answerText: formData.get("answerText"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter an answer" };
  }

  const { questionId, answerText } = parsed.data;

  const question = await prisma.globalQuestion.findUnique({ where: { id: questionId } });
  if (!question) return { error: "Question not found" };

  if (isLocked(question.lockedAt)) {
    return { error: "This question is locked — predictions are closed" };
  }
  if (question.answerType === "number" && !/^\d+$/.test(answerText)) {
    return { error: "Enter a whole number" };
  }

  await prisma.globalPrediction.upsert({
    where: { userId_globalQuestionId: { userId: user.id, globalQuestionId: questionId } },
    update: { answerText },
    create: { userId: user.id, globalQuestionId: questionId, answerText },
  });

  revalidatePath("/predict/globals");
  return { ok: true };
}
