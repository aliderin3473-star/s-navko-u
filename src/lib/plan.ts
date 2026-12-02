import "server-only";
import { db } from "./db";
import { examSubjectIds } from "./questions";
import { dayStart, generatePlan, redistribute, type PlanTopic } from "./planner";

const DAY = 86400000;

export async function getOrCreatePlan(userId: string) {
  return (await db.studyPlan.findFirst({ where: { userId }, orderBy: { createdAt: "desc" } }))
    ?? db.studyPlan.create({ data: { userId, startDate: dayStart(new Date()), endDate: new Date(Date.now() + 365 * DAY) } });
}

// Öğrencinin güncel verisinden 14 günlük program üretir; bugünden itibaren bekleyen otomatik görevleri yeniler,
// tamamlanan ve öğrencinin elle eklediği görevlere dokunmaz.
export async function regeneratePlan(userId: string, profile: { examId: string; dailyGoalMinutes: number; examDate: Date | null; weakSubjects: string[]; strongSubjects: string[] }) {
  const plan = await getOrCreatePlan(userId);
  const ids = await examSubjectIds(profile.examId);
  const [topics, stats, due] = await Promise.all([
    db.topic.findMany({ where: { subjectId: { in: ids } }, select: { id: true, name: true, subjectId: true, subject: { select: { name: true } }, progress: { where: { userId }, select: { status: true } } } }),
    db.$queryRaw<{ topicId: string; total: bigint; correct: bigint }[]>`
      SELECT q."topicId", COUNT(*) total, SUM(CASE WHEN a."isCorrect" THEN 1 ELSE 0 END) correct
      FROM "QuestionAttempt" a JOIN "Question" q ON q.id = a."questionId" WHERE a."userId" = ${userId} GROUP BY q."topicId"`,
    db.wrongAnswer.count({ where: { userId, mastered: false } }),
  ]);
  const st = new Map(stats.map((s) => [s.topicId, s]));
  const pt: PlanTopic[] = topics.map((t) => ({
    id: t.id, name: t.name, subjectId: t.subjectId, subjectName: t.subject.name, status: t.progress[0]?.status ?? "NOT_STARTED",
    total: Number(st.get(t.id)?.total ?? 0), correct: Number(st.get(t.id)?.correct ?? 0),
    weakSubject: profile.weakSubjects.includes(t.subjectId), strongSubject: profile.strongSubjects.includes(t.subjectId),
  }));
  const today = dayStart(new Date());
  const tasks = generatePlan({ start: today, days: 14, dailyMinutes: profile.dailyGoalMinutes, topics: pt, dueReviews: due, examDate: profile.examDate });
  await db.$transaction([
    db.studyTask.deleteMany({ where: { planId: plan.id, status: "PENDING", kind: { not: "CUSTOM" }, date: { gte: today } } }),
    db.studyTask.createMany({ data: tasks.map((t) => ({ ...t, planId: plan.id })) }),
  ]);
}

// Dünden kalan bekleyen görevleri önümüzdeki 7 güne dengeli dağıtır.
export async function carryOverTasks(planId: string) {
  const today = dayStart(new Date());
  const overdue = await db.studyTask.findMany({ where: { planId, status: "PENDING", date: { lt: today } }, select: { id: true, date: true, minutes: true } });
  if (!overdue.length) return;
  const upcoming = await db.studyTask.findMany({ where: { planId, status: "PENDING", date: { gte: today, lt: new Date(today.getTime() + 7 * DAY) } }, select: { date: true, minutes: true } });
  const moves = redistribute(overdue, upcoming, today);
  await db.$transaction(moves.map((m) => db.studyTask.update({ where: { id: m.id }, data: { date: m.date } })));
}
