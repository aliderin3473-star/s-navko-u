"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { awardAchievements } from "@/lib/gamification";

export async function logFocus(minutes: number, topicId: string | null) {
  const user = await requireUser();
  const m = z.number().int().min(1).max(180).parse(Math.round(minutes));
  const t = topicId ? (await db.topic.findUnique({ where: { id: topicId }, select: { id: true } }))?.id ?? null : null;
  await db.studySession.create({ data: { userId: user.id, kind: "POMODORO", minutes: m, topicId: t } });
  await awardAchievements(user.id);
  revalidatePath("/odak");
}
