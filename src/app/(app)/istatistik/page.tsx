import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { examSubjectIds } from "@/lib/questions";
import { startOfDay, subjectSuccess, topicSuccess } from "@/lib/stats";
import { Bar, Stat, pct, toneFor } from "@/components/ui";

const DAY = 86400000;

export default async function Istatistik() {
  const { user, profile } = await requireProfile();
  const today = startOfDay();
  const d30 = new Date(today.getTime() - 29 * DAY);
  const ids = await examSubjectIds(profile.examId);
  const [daily, sessions, subjects, worst, totals, reviewStats, masteredRecent, activeWrong, mocks, firstDay] = await Promise.all([
    db.$queryRaw<{ d: Date; total: bigint; correct: bigint; sec: bigint }[]>`
      SELECT date_trunc('day', "createdAt") d, COUNT(*) total, SUM(CASE WHEN "isCorrect" THEN 1 ELSE 0 END) correct, SUM("timeSpentSec") sec
      FROM "QuestionAttempt" WHERE "userId" = ${user.id} AND "createdAt" >= ${d30} GROUP BY 1`,
    db.$queryRaw<{ d: Date; m: bigint }[]>`SELECT date_trunc('day', "createdAt") d, SUM(minutes) m FROM "StudySession" WHERE "userId" = ${user.id} AND "createdAt" >= ${d30} GROUP BY 1`,
    db.subject.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }),
    topicSuccess(user.id, 6),
    db.questionAttempt.groupBy({ by: ["isCorrect"], where: { userId: user.id }, _count: true }),
    // Tekrar başarısı: yanlış defterine girdikten SONRA aynı soruya verilen cevapların doğruluk oranı
    db.$queryRaw<{ total: bigint; correct: bigint }[]>`
      SELECT COUNT(*) total, SUM(CASE WHEN a."isCorrect" THEN 1 ELSE 0 END) correct FROM "QuestionAttempt" a
      JOIN "WrongAnswer" w ON w."questionId" = a."questionId" AND w."userId" = a."userId" WHERE a."userId" = ${user.id} AND a."createdAt" > w."createdAt"`,
    db.wrongAnswer.count({ where: { userId: user.id, mastered: true, lastReviewAt: { gte: d30 } } }),
    db.wrongAnswer.count({ where: { userId: user.id, mastered: false } }),
    db.mockExamResult.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" }, take: 20, select: { id: true, net: true, createdAt: true } }),
    db.questionAttempt.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
  ]);
  const success = await subjectSuccess(user.id, ids);
  const byDay = new Map(daily.map((r) => [startOfDay(new Date(r.d)).getTime(), r]));
  const sessDay = new Map(sessions.map((r) => [startOfDay(new Date(r.d)).getTime(), Number(r.m)]));
  const days = Array.from({ length: 30 }, (_, i) => {
    const t = d30.getTime() + i * DAY, r = byDay.get(t);
    return { t, total: Number(r?.total ?? 0), correct: Number(r?.correct ?? 0), min: Math.round(Number(r?.sec ?? 0) / 60) + (sessDay.get(t) ?? 0) };
  });
  const sum = (n: number, k: "total" | "min") => days.slice(-n).reduce((s, d) => s + d[k], 0);
  const maxQ = Math.max(...days.map((d) => d.total), 1);
  const correct = totals.find((t) => t.isCorrect)?._count ?? 0;
  const all = totals.reduce((s, t) => s + t._count, 0);
  const rv = reviewStats[0] ?? { total: BigInt(0), correct: BigInt(0) };
  const activeDays = firstDay ? Math.min(30, Math.floor((today.getTime() - startOfDay(firstDay.createdAt).getTime()) / DAY) + 1) : 0;
  const goalHit = days.slice(-activeDays || 30).filter((d) => d.total >= profile.dailyGoalQuestions).length;
  const name = (id: string) => subjects.find((s) => s.id === id)?.name ?? "";
  const ranked = success.filter((s) => s.total >= 3).sort((a, b) => b.correct / b.total - a.correct / a.total);
  const maxNet = Math.max(...mocks.map((m) => m.net), 1);

  return (
    <div className="space-y-4">
      <h1 className="h1">İstatistikler</h1>
      <section className="grid grid-cols-3 gap-2">
        <Stat label="Bugün" value={sum(1, "total")} sub={`${sum(1, "min")} dk`} />
        <Stat label="Son 7 gün" value={sum(7, "total")} sub={`${Math.round(sum(7, "min") / 60 * 10) / 10} saat`} />
        <Stat label="Son 30 gün" value={sum(30, "total")} sub={`${Math.round(sum(30, "min") / 60 * 10) / 10} saat`} />
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">Günlük soru sayısı <span className="text-xs font-normal text-muted">(son 30 gün · yeşil: günlük hedef aşıldı)</span></h2>
        <div className="flex h-32 items-end gap-[3px]" role="img" aria-label="Son 30 günün günlük soru sayıları">
          {days.map((d) => (
            <div key={d.t} className="group relative flex-1" style={{ height: "100%" }}>
              <div className={`absolute bottom-0 w-full rounded-t ${d.total >= profile.dailyGoalQuestions ? "bg-emerald-500" : d.total ? "bg-indigo-400" : "bg-soft"}`} style={{ height: `${Math.max(3, (d.total / maxQ) * 100)}%` }}
                title={`${new Date(d.t).toLocaleDateString("tr-TR")}: ${d.total} soru, %${pct(d.correct, d.total)} doğru, ${d.min} dk`} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-muted"><span>{d30.toLocaleDateString("tr-TR", { day: "numeric", month: "short" })}</span><span>Bugün</span></div>
      </section>

      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Doğru oranı" value={all ? `%${pct(correct, all)}` : "—"} sub={`${correct} D · ${all - correct} Y`} />
        <Stat label="Tekrar başarısı" value={Number(rv.total) ? `%${pct(Number(rv.correct), Number(rv.total))}` : "—"} sub="yanlışları tekrar çözünce" />
        <Stat label="Öğrenme hızı" value={masteredRecent} sub={`yanlış öğrenildi (30 gün) · ${activeWrong} aktif`} />
        <Stat label="Hedefe ulaşma" value={activeDays ? `%${pct(goalHit, activeDays)}` : "—"} sub={`${goalHit}/${activeDays || 0} gün`} />
      </section>

      <section className="card space-y-2.5">
        <h2 className="font-semibold">Ders bazında başarı</h2>
        {success.map((s) => { const p = pct(s.correct, s.total); return (
          <div key={s.subjectId} className="space-y-1"><div className="flex justify-between text-sm"><span>{name(s.subjectId)}</span><span className="text-muted">{s.total ? `%${p} · ${s.total} soru` : "—"}</span></div><Bar value={s.total ? p : 0} tone={s.total ? toneFor(p) : "brand"} /></div>
        ); })}
        {ranked.length > 0 && <p className="pt-1 text-xs text-muted">En başarılı: <b className="text-ok">{name(ranked[0].subjectId)}</b>{ranked.length > 1 && <> · Geliştirilmeli: <b className="text-bad">{name(ranked[ranked.length - 1].subjectId)}</b></>}</p>}
      </section>

      <section className="card space-y-2">
        <div className="flex items-center justify-between"><h2 className="font-semibold">En çok yanlış yapılan konular</h2><Link href="/analiz" className="text-xs font-semibold text-brand">Detaylı eksik analizi →</Link></div>
        {!worst.length && <p className="text-sm text-muted">Henüz yanlış yok.</p>}
        {worst.map((t) => (
          <Link key={t.topicId} href={`/coz?topicId=${t.topicId}&count=10`} className="flex items-center gap-2 text-sm">
            <span className="flex-1">{t.name}</span><span className="text-xs text-bad">{t.wrong}/{t.total} yanlış</span><span className="text-xs font-semibold text-brand">Çöz →</span>
          </Link>
        ))}
      </section>

      <section className="card">
        <h2 className="mb-3 font-semibold">Deneme gelişimi</h2>
        {!mocks.length ? <p className="text-sm text-muted">Henüz deneme yok. <Link href="/denemeler" className="text-brand">Deneme çöz →</Link></p> : (
          <div className="flex h-28 items-end gap-2">
            {mocks.map((m) => (
              <Link key={m.id} href={`/denemeler/sonuc/${m.id}`} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] font-semibold">{m.net}</span>
                <div className="w-full rounded-t-lg bg-gradient-to-t from-indigo-500 to-blue-400" style={{ height: `${Math.max(4, (Math.max(m.net, 0) / maxNet) * 80)}%` }} />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
