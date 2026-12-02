import "server-only";
import { db } from "./db";
import { startOfDay, streakDays } from "./stats";
import { notify } from "./notify";

// Rozetleri koşullar sağlandıkça verir; zaten kazanılanlar atlanır. Rekabet değil kişisel ilerleme odaklıdır.
export async function awardAchievements(userId: string) {
  const today = startOfDay();
  const [earned, total, mastered, mocks, pomos, todayCount, profile] = await Promise.all([
    db.userAchievement.findMany({ where: { userId }, select: { achievement: { select: { code: true } } } }),
    db.questionAttempt.count({ where: { userId } }),
    db.wrongAnswer.count({ where: { userId, mastered: true } }),
    db.mockExamResult.count({ where: { userId } }),
    db.studySession.count({ where: { userId, kind: "POMODORO" } }),
    db.questionAttempt.count({ where: { userId, createdAt: { gte: today } } }),
    db.studentProfile.findFirst({ where: { userId, isActive: true }, select: { dailyGoalQuestions: true } }),
  ]);
  const have = new Set(earned.map((e) => e.achievement.code));
  const goalHit = !!profile && todayCount >= profile.dailyGoalQuestions;
  if (goalHit) await notify(userId, { kind: "GOAL", title: "Günlük hedef tamamlandı 🎯", body: `Bugün ${todayCount} soru çözdün. Harika iş!`, href: "/istatistik", dedupeKey: `goal:${userId}:${today.toISOString().slice(0, 10)}` });
  const want: string[] = [];
  if (total >= 1) want.push("FIRST_Q");
  if (total >= 100) want.push("Q100");
  if (total >= 1000) want.push("Q1000");
  if (mastered >= 10) want.push("MASTER10");
  if (mocks >= 1) want.push("MOCK1");
  if (pomos >= 10) want.push("POMO10");
  if (goalHit) want.push("GOAL1");
  if (!have.has("STREAK30")) { const st = await streakDays(userId); if (st >= 7) want.push("STREAK7"); if (st >= 30) want.push("STREAK30"); }
  const newCodes = want.filter((c) => !have.has(c));
  if (!newCodes.length) return;
  const achs = await db.achievement.findMany({ where: { code: { in: newCodes } } });
  await db.userAchievement.createMany({ data: achs.map((a) => ({ userId, achievementId: a.id })), skipDuplicates: true });
  for (const a of achs) await notify(userId, { kind: "BADGE", title: `Yeni rozet: ${a.name} 🏅`, body: a.description, href: "/rozetler", dedupeKey: `badge:${userId}:${a.code}` });
}
