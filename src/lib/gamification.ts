import "server-only";
import { db } from "./db";
import { streakDays } from "./stats";

// Rozetleri koşullar sağlandıkça verir; zaten kazanılanlar atlanır.
export async function awardAchievements(userId: string) {
  const [earned, total, mastered] = await Promise.all([
    db.userAchievement.findMany({ where: { userId }, select: { achievement: { select: { code: true } } } }),
    db.questionAttempt.count({ where: { userId } }),
    db.wrongAnswer.count({ where: { userId, mastered: true } }),
  ]);
  const have = new Set(earned.map((e) => e.achievement.code));
  const want: string[] = [];
  if (total >= 1) want.push("FIRST_Q");
  if (total >= 100) want.push("Q100");
  if (mastered >= 10) want.push("MASTER10");
  if (!have.has("STREAK7") && (await streakDays(userId)) >= 7) want.push("STREAK7");
  const newCodes = want.filter((c) => !have.has(c));
  if (!newCodes.length) return;
  const achs = await db.achievement.findMany({ where: { code: { in: newCodes } } });
  await db.userAchievement.createMany({ data: achs.map((a) => ({ userId, achievementId: a.id })), skipDuplicates: true });
  await db.notification.createMany({ data: achs.map((a) => ({ userId, title: `Yeni rozet: ${a.name}`, body: a.description })) });
}
