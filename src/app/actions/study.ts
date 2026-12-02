"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { TopicStatus, WrongReason } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isAnswerCorrect, review } from "@/lib/srs";
import { awardAchievements } from "@/lib/gamification";

export async function answerQuestion(questionId: string, selected: string[], timeSpentSec: number) {
  const user = await requireUser();
  const q = await db.question.findUniqueOrThrow({
    where: { id: questionId },
    select: { explanation: true, options: { select: { id: true, isCorrect: true } } },
  });
  const correctIds = q.options.filter((o) => o.isCorrect).map((o) => o.id);
  const sel = z.array(z.string()).max(10).parse(selected).filter((id) => q.options.some((o) => o.id === id));
  const isCorrect = isAnswerCorrect(sel, correctIds);
  await db.questionAttempt.create({
    data: { userId: user.id, questionId, selected: sel, isCorrect, timeSpentSec: Math.min(Math.max(0, Math.round(timeSpentSec)), 3600) },
  });
  const existing = await db.wrongAnswer.findUnique({ where: { userId_questionId: { userId: user.id, questionId } } });
  if (existing) {
    const r = review(existing, isCorrect);
    await db.wrongAnswer.update({
      where: { id: existing.id },
      data: { ...r, reviewCount: { increment: 1 }, lastReviewAt: new Date(), ...(isCorrect ? {} : { givenAnswer: sel }) },
    });
  } else if (!isCorrect) {
    await db.wrongAnswer.create({ data: { userId: user.id, questionId, givenAnswer: sel } });
  }
  await awardAchievements(user.id);
  return { isCorrect, correctIds, explanation: q.explanation };
}

export async function setWrongReason(questionId: string, reason: WrongReason) {
  const user = await requireUser();
  await db.wrongAnswer.updateMany({ where: { userId: user.id, questionId }, data: { reason: z.enum(WrongReason).parse(reason) } });
}

export async function toggleBookmark(questionId: string, kind: "FAVORITE" | "LATER") {
  const user = await requireUser();
  const key = { userId_questionId_kind: { userId: user.id, questionId, kind } };
  const has = await db.bookmark.findUnique({ where: key });
  if (has) await db.bookmark.delete({ where: key });
  else await db.bookmark.create({ data: { userId: user.id, questionId, kind } });
  return !has;
}

export async function reportQuestion(questionId: string, message: string) {
  const user = await requireUser();
  const msg = z.string().trim().min(3).max(1000).parse(message);
  await db.questionReport.create({ data: { userId: user.id, questionId, message: msg } });
}

export async function setTopicStatus(topicId: string, status: TopicStatus) {
  const user = await requireUser();
  const s = z.enum(TopicStatus).parse(status);
  await db.learningProgress.upsert({
    where: { userId_topicId: { userId: user.id, topicId } },
    update: { status: s }, create: { userId: user.id, topicId, status: s },
  });
  revalidatePath("/dersler", "layout");
}
