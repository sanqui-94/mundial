"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-helpers";
import type { SaveState } from "@/lib/actions/predictions";

const SetLockSchema = z.object({
  targetType: z.enum(["group", "all-groups", "question"]),
  targetId: z.string(),
  lockedAt: z
    .string()
    .transform((s) => (s.trim() === "" ? null : new Date(s)))
    .refine((d) => d === null || !Number.isNaN(d.getTime()), "Invalid date"),
});

export async function setLockDate(
  _prev: SaveState,
  formData: FormData,
): Promise<SaveState> {
  await requireAdmin();

  const parsed = SetLockSchema.safeParse({
    targetType: formData.get("targetType"),
    targetId: formData.get("targetId") ?? "",
    lockedAt: formData.get("lockedAt"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid lock date" };
  }

  const { targetType, targetId, lockedAt } = parsed.data;

  if (targetType === "all-groups") {
    await prisma.group.updateMany({ data: { lockedAt } });
  } else if (targetType === "group") {
    const group = await prisma.group.findUnique({ where: { id: targetId } });
    if (!group) return { error: "Group not found" };
    await prisma.group.update({ where: { id: targetId }, data: { lockedAt } });
  } else {
    const question = await prisma.globalQuestion.findUnique({ where: { id: targetId } });
    if (!question) return { error: "Question not found" };
    await prisma.globalQuestion.update({ where: { id: targetId }, data: { lockedAt } });
  }

  revalidatePath("/admin/lock-dates");
  revalidatePath("/predict/groups");
  revalidatePath("/predict/globals");
  return { ok: true };
}
