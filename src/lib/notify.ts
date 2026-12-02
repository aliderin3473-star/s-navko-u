import "server-only";
import webpush from "web-push";
import { db } from "./db";
import { startOfDay } from "./stats";

const VAPID = process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY;
if (VAPID) webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:admin@example.com", process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
export const pushEnabled = () => Boolean(VAPID);

type N = { kind: string; title: string; body: string; href?: string; dedupeKey?: string };
type SettingKey = "dailyReminder" | "reviewDue" | "pendingTasks" | "examCountdown" | "weeklyReport" | "goalReached";
const KIND_SETTING: Record<string, SettingKey | undefined> = { DAILY: "dailyReminder", REVIEW: "reviewDue", TASKS: "pendingTasks", EXAM: "examCountdown", WEEKLY: "weeklyReport", GOAL: "goalReached", MOCK: "pendingTasks" };

export async function getSettings(userId: string) {
  return (await db.notificationSetting.findUnique({ where: { userId } })) ?? (await db.notificationSetting.create({ data: { userId } }));
}

// Kullanıcı tercihine uyar, aynı dedupeKey ile ikinci kez oluşturmaz, açıksa Web Push gönderir.
export async function notify(userId: string, n: N) {
  const s = await getSettings(userId);
  const key = KIND_SETTING[n.kind];
  if (key && !s[key]) return false;
  const created = await db.notification.createMany({ data: [{ userId, ...n }], skipDuplicates: true });
  if (!created.count) return false;
  if (VAPID && s.push) {
    const subs = await db.pushSubscription.findMany({ where: { userId } });
    await Promise.all(subs.map((p) => webpush.sendNotification({ endpoint: p.endpoint, keys: { p256dh: p.p256dh, auth: p.auth } }, JSON.stringify({ title: n.title, body: n.body, href: n.href }))
      .catch(async (e) => { if (e?.statusCode === 404 || e?.statusCode === 410) await db.pushSubscription.delete({ where: { id: p.id } }); })));
  }
  return true;
}

const MILESTONES = [100, 60, 30, 14, 7, 3, 1];

// Sayfa açılışında aynı kullanıcı için günde bir kez çalıştırmak üzere süreç içi kısıtlama (cron ayrıca tümünü üretir).
const lastRun = new Map<string, string>();
export async function generateDailyNotificationsThrottled(userId: string) {
  const d = startOfDay().toISOString().slice(0, 10);
  if (lastRun.get(userId) === d) return;
  lastRun.set(userId, d);
  if (lastRun.size > 50000) lastRun.clear();
  await generateDailyNotifications(userId);
}

// Günlük bildirim üretimi (idempotent). Cron ile tüm kullanıcılar için veya sayfa açılışında tek kullanıcı için çalışır.
export async function generateDailyNotifications(userId: string, opts: { evening?: boolean } = {}) {
  const today = startOfDay(), d = today.toISOString().slice(0, 10);
  const profile = await db.studentProfile.findFirst({ where: { userId, isActive: true }, include: { exam: { select: { name: true } } } });
  if (!profile) return;
  const [due, pending, studied, lastMock] = await Promise.all([
    db.wrongAnswer.count({ where: { userId, mastered: false, nextReviewAt: { lte: new Date() } } }),
    db.studyTask.count({ where: { plan: { userId }, status: "PENDING", date: { gte: today, lt: new Date(today.getTime() + 86400000) } } }),
    db.questionAttempt.count({ where: { userId, createdAt: { gte: today } } }),
    db.mockExamResult.findFirst({ where: { userId }, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
  ]);
  if (due) await notify(userId, { kind: "REVIEW", title: "Tekrar zamanı 🔁", body: `${due} yanlış sorunun tekrar zamanı geldi.`, href: "/coz?mode=review&count=20", dedupeKey: `review:${userId}:${d}` });
  if (pending) await notify(userId, { kind: "TASKS", title: "Bugünün görevleri", body: `Programında bugün ${pending} görev seni bekliyor.`, href: "/program", dedupeKey: `tasks:${userId}:${d}` });
  if (profile.examDate) {
    const left = Math.ceil((profile.examDate.getTime() - Date.now()) / 86400000);
    if (MILESTONES.includes(left)) await notify(userId, { kind: "EXAM", title: `${profile.exam.name}: ${left} gün kaldı`, body: left <= 7 ? "Son düzlük! Tekrar ve denemelere ağırlık ver." : "Planına sadık kalırsan hazır olacaksın.", href: "/program", dedupeKey: `exam:${userId}:${left}` });
  }
  if (!lastMock || Date.now() - lastMock.createdAt.getTime() > 7 * 86400000)
    await notify(userId, { kind: "MOCK", title: "Deneme zamanı 🏁", body: "Bir haftadır deneme çözmedin. Kısa bir deneme ile seviyeni ölç.", href: "/denemeler", dedupeKey: `mock:${userId}:w${Math.floor(today.getTime() / (7 * 86400000))}` });
  if (today.getDay() === 1) {
    const w = await db.questionAttempt.groupBy({ by: ["isCorrect"], where: { userId, createdAt: { gte: new Date(today.getTime() - 7 * 86400000), lt: today } }, _count: true });
    const tot = w.reduce((s, x) => s + x._count, 0), ok = w.find((x) => x.isCorrect)?._count ?? 0;
    await notify(userId, { kind: "WEEKLY", title: "Haftalık performans raporu 📊", body: tot ? `Geçen hafta ${tot} soru çözdün, doğru oranın %${Math.round((ok / tot) * 100)}.` : "Geçen hafta soru çözmedin. Bu hafta küçük adımlarla başla!", href: "/istatistik", dedupeKey: `weekly:${userId}:${d}` });
  }
  if (opts.evening && !studied) await notify(userId, { kind: "DAILY", title: "Bugün çalışmayı unutma 📚", body: "Serini korumak için 10 soru yeterli.", href: "/coz?count=10", dedupeKey: `daily:${userId}:${d}` });
}
