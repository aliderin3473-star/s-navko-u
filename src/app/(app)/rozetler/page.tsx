import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { startOfDay, streakDays } from "@/lib/stats";
import { levelFrom, xpFrom } from "@/lib/xp";
import { Bar, pct } from "@/components/ui";

export default async function Rozetler() {
  const { user, profile } = await requireProfile();
  const today = startOfDay(), dow = (today.getDay() + 6) % 7, weekStart = new Date(today.getTime() - dow * 86400000), monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const [all, mine, totals, weekQ, weekMin, streak] = await Promise.all([
    db.achievement.findMany({ orderBy: { points: "asc" } }),
    db.userAchievement.findMany({ where: { userId: user.id } }),
    db.questionAttempt.groupBy({ by: ["isCorrect"], where: { userId: user.id }, _count: true }),
    db.questionAttempt.count({ where: { userId: user.id, createdAt: { gte: weekStart } } }),
    db.studySession.aggregate({ where: { userId: user.id, createdAt: { gte: weekStart } }, _sum: { minutes: true } }),
    streakDays(user.id),
  ]);
  const got = new Map(mine.map((m) => [m.achievementId, m.earnedAt]));
  const tot = totals.reduce((s, t) => s + t._count, 0), cor = totals.find((t) => t.isCorrect)?._count ?? 0;
  const xp = xpFrom(tot, cor, all.filter((a) => got.has(a.id)).reduce((s, a) => s + a.points, 0));
  const lvl = levelFrom(xp);
  // Haftalık hedef: 5 günlük hedef (dinlenme günlerine izin verir, öğrenciyi strese sokmaz)
  const weekGoal = profile.dailyGoalQuestions * 5;
  const thisMonth = all.filter((a) => (got.get(a.id) ?? 0) >= monthStart);
  return (
    <div className="space-y-4">
      <h1 className="h1">Başarılarım</h1>
      <section className="hero-bg space-y-2 rounded-3xl p-5 text-white">
        <p className="text-sm text-blue-100">Seviye</p><p className="text-4xl font-extrabold">{lvl.level}</p>
        <div className="h-2.5 overflow-hidden rounded-full bg-white/20"><div className="h-full bg-gradient-to-r from-amber-300 to-orange-400" style={{ width: `${pct(lvl.into, lvl.need)}%` }} /></div>
        <p className="text-xs text-blue-100">{xp.toLocaleString("tr-TR")} XP · sonraki seviyeye {lvl.need - lvl.into} XP · 🔥 {streak} gün seri</p>
      </section>
      <section className="card space-y-2">
        <h2 className="font-semibold">Bu haftanın hedefi</h2>
        <div className="flex justify-between text-sm"><span>{weekQ} / {weekGoal} soru</span><span className="text-muted">{weekMin._sum.minutes ?? 0} dk odak</span></div>
        <Bar value={pct(weekQ, weekGoal)} tone={weekQ >= weekGoal ? "ok" : "brand"} />
        <p className="text-xs text-muted">{weekQ >= weekGoal ? "Haftalık hedefini tamamladın, tebrikler! 🎉" : "Haftalık hedef 5 günlük çalışmaya göre hesaplanır; dinlenmek de planın parçası."}</p>
      </section>
      {thisMonth.length > 0 && <section className="card"><h2 className="mb-2 font-semibold">Bu ayın başarıları</h2><div className="flex flex-wrap gap-2">{thisMonth.map((a) => <span key={a.id} className="chip">🏅 {a.name}</span>)}</div></section>}
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {all.map((a) => { const at = got.get(a.id); return (
          <div key={a.id} className={`card space-y-1 !p-3 text-center ${at ? "" : "opacity-50 grayscale"}`}>
            <p className="text-3xl">{at ? "🏅" : "🔒"}</p><p className="font-semibold">{a.name}</p><p className="text-xs text-muted">{a.description}</p>
            <p className="text-[11px] font-semibold text-brand">+{a.points} XP{at && ` · ${at.toLocaleDateString("tr-TR")}`}</p>
          </div>); })}
      </section>
    </div>
  );
}
