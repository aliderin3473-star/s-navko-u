import "server-only";
import { db } from "./db";

const dayKey = (d: Date) => d.toISOString().slice(0, 10);
export const startOfDay = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

// Soru çözülen veya çalışma kaydı olan ardışık gün sayısı (bugün henüz çalışılmadıysa dünden sayar).
export async function streakDays(userId: string) {
  const since = new Date(Date.now() - 400 * 86400000);
  const [a, s] = await Promise.all([
    db.questionAttempt.findMany({ where: { userId, createdAt: { gte: since } }, select: { createdAt: true } }),
    db.studySession.findMany({ where: { userId, createdAt: { gte: since } }, select: { createdAt: true } }),
  ]);
  const days = new Set([...a, ...s].map((x) => dayKey(x.createdAt)));
  let d = startOfDay();
  if (!days.has(dayKey(d))) d = new Date(d.getTime() - 86400000);
  let n = 0;
  while (days.has(dayKey(d))) { n++; d = new Date(d.getTime() - 86400000); }
  return n;
}

export async function subjectSuccess(userId: string, subjectIds: string[]) {
  const rows = await db.$queryRaw<{ subjectId: string; total: bigint; correct: bigint }[]>`
    SELECT t."subjectId", COUNT(*) AS total, SUM(CASE WHEN a."isCorrect" THEN 1 ELSE 0 END) AS correct
    FROM "QuestionAttempt" a JOIN "Question" q ON q.id = a."questionId" JOIN "Topic" t ON t.id = q."topicId"
    WHERE a."userId" = ${userId} GROUP BY t."subjectId"`;
  const m = new Map(rows.map((r) => [r.subjectId, { total: Number(r.total), correct: Number(r.correct) }]));
  return subjectIds.map((id) => ({ subjectId: id, ...(m.get(id) ?? { total: 0, correct: 0 }) }));
}

export async function topicSuccess(userId: string, limit = 5) {
  const rows = await db.$queryRaw<{ topicId: string; name: string; total: bigint; wrong: bigint }[]>`
    SELECT t.id AS "topicId", t.name, COUNT(*) AS total, SUM(CASE WHEN a."isCorrect" THEN 0 ELSE 1 END) AS wrong
    FROM "QuestionAttempt" a JOIN "Question" q ON q.id = a."questionId" JOIN "Topic" t ON t.id = q."topicId"
    WHERE a."userId" = ${userId} GROUP BY t.id, t.name
    HAVING SUM(CASE WHEN a."isCorrect" THEN 0 ELSE 1 END) > 0
    ORDER BY wrong DESC, total DESC LIMIT ${limit}`;
  return rows.map((r) => ({ topicId: r.topicId, name: r.name, total: Number(r.total), wrong: Number(r.wrong) }));
}
