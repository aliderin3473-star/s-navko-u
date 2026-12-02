import "server-only";
import { db } from "./db";
import { isAnswerCorrect, review } from "./srs";

type Q = { id: string; options: { id: string; isCorrect: boolean }[] };

// Tek bir cevabı kaydeder: deneme kaydı + yanlış defteri / aralıklı tekrar güncellemesi.
export async function recordAnswer(userId: string, q: Q, selected: string[], timeSpentSec: number, mockResultId?: string) {
  const sel = selected.filter((id) => q.options.some((o) => o.id === id));
  const correctIds = q.options.filter((o) => o.isCorrect).map((o) => o.id);
  const isCorrect = isAnswerCorrect(sel, correctIds);
  await db.questionAttempt.create({
    data: { userId, questionId: q.id, selected: sel, isCorrect, mockResultId, timeSpentSec: Math.min(Math.max(0, Math.round(timeSpentSec)), 3600) },
  });
  const existing = await db.wrongAnswer.findUnique({ where: { userId_questionId: { userId, questionId: q.id } } });
  if (existing) {
    await db.wrongAnswer.update({
      where: { id: existing.id },
      data: { ...review(existing, isCorrect), reviewCount: { increment: 1 }, lastReviewAt: new Date(), ...(isCorrect ? {} : { givenAnswer: sel }) },
    });
  } else if (!isCorrect) {
    await db.wrongAnswer.create({ data: { userId, questionId: q.id, givenAnswer: sel } });
  }
  return { isCorrect, correctIds };
}
