import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { examSubjectIds } from "@/lib/questions";
import { startOfDay, streakDays, subjectSuccess, topicSuccess } from "@/lib/stats";
import { Bar, Stat, pct, toneFor } from "@/components/ui";

export default async function Panel() {
  const { user, profile } = await requireProfile();

  const today = startOfDay();
  const week = new Date(today.getTime() - 6 * 86400000);
  const subjectIds = await examSubjectIds(profile.examId);
  const [todayAtt, weekAtt, todaySess, weekSess, subjects, totalTopics, progress, dueCount, weakTopics, streak, lastAttempt, lastMock] = await Promise.all([
    db.questionAttempt.aggregate({ where: { userId: user.id, createdAt: { gte: today } }, _count: true, _sum: { timeSpentSec: true } }),
    db.questionAttempt.aggregate({ where: { userId: user.id, createdAt: { gte: week } }, _sum: { timeSpentSec: true } }),
    db.studySession.aggregate({ where: { userId: user.id, createdAt: { gte: today } }, _sum: { minutes: true } }),
    db.studySession.aggregate({ where: { userId: user.id, createdAt: { gte: week } }, _sum: { minutes: true } }),
    db.subject.findMany({ where: { id: { in: subjectIds } }, select: { id: true, name: true } }),
    db.topic.count({ where: { subjectId: { in: subjectIds } } }),
    db.learningProgress.groupBy({ by: ["status"], where: { userId: user.id, topic: { subjectId: { in: subjectIds } } }, _count: true }),
    db.wrongAnswer.count({ where: { userId: user.id, mastered: false, nextReviewAt: { lte: new Date() } } }),
    topicSuccess(user.id, 3),
    streakDays(user.id),
    db.questionAttempt.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { question: { select: { topic: { select: { id: true, name: true, subjectId: true } } } } } }),
    db.mockExamResult.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { mockExam: { select: { title: true } } } }),
  ]);
  const success = await subjectSuccess(user.id, subjectIds);

  const solvedToday = todayAtt._count;
  const minutesToday = Math.round((todayAtt._sum.timeSpentSec ?? 0) / 60) + (todaySess._sum.minutes ?? 0);
  const minutesWeek = Math.round((weekAtt._sum.timeSpentSec ?? 0) / 60) + (weekSess._sum.minutes ?? 0);
  const count = (s: string) => progress.find((p) => p.status === s)?._count ?? 0;
  const done = count("DONE");
  const daysLeft = profile.examDate ? Math.max(0, Math.ceil((profile.examDate.getTime() - Date.now()) / 86400000)) : null;
  const name = (id: string) => subjects.find((s) => s.id === id)?.name ?? "";

  // Kural tabanlı öneriler (AI aşamasında zenginleştirilecek)
  const recs: { text: string; href: string }[] = [];
  if (dueCount) recs.push({ text: `${dueCount} yanlış sorunun tekrar zamanı geldi`, href: "/coz?mode=review&count=20" });
  for (const t of weakTopics) recs.push({ text: `"${t.name}" konusunda ${t.wrong} yanlışın var — tekrar çöz`, href: `/coz?topicId=${t.topicId}&count=10` });
  for (const id of profile.weakSubjects.slice(0, 2)) if (name(id)) recs.push({ text: `Zayıf dersin: ${name(id)} — 10 soruluk kısa test`, href: `/coz?subjectId=${id}&count=10` });
  if (!recs.length) recs.push({ text: "Güne 10 soruluk karışık bir testle başla", href: "/coz?count=10" });

  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm text-muted">Merhaba {user.name.split(" ")[0]} 👋</p>
        <h1 className="h1">{profile.exam.name} hazırlığın</h1>
      </header>

      <section className="card space-y-3">
        <div className="flex items-baseline justify-between"><h2 className="font-semibold">Günün hedefi</h2>
          <span className="text-xs text-muted">🔥 {streak} günlük seri</span></div>
        <div className="space-y-1"><div className="flex justify-between text-sm"><span>Soru</span><span>{solvedToday}/{profile.dailyGoalQuestions}</span></div><Bar value={pct(solvedToday, profile.dailyGoalQuestions)} /></div>
        <div className="space-y-1"><div className="flex justify-between text-sm"><span>Süre</span><span>{minutesToday}/{profile.dailyGoalMinutes} dk</span></div><Bar value={pct(minutesToday, profile.dailyGoalMinutes)} /></div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Sınava kalan" value={daysLeft ?? "—"} sub={daysLeft !== null ? "gün" : "tarih girilmedi"} />
        <Stat label="Haftalık süre" value={`${Math.floor(minutesWeek / 60)}s ${minutesWeek % 60}dk`} />
        <Stat label="Tamamlanan konu" value={`${done}/${totalTopics}`} sub={`${totalTopics - done} bekliyor`} />
        <Stat label="Son deneme" value={lastMock ? `${lastMock.net} net` : "—"} sub={lastMock?.mockExam.title ?? "henüz yok"} />
      </section>

      <section className="card space-y-2">
        <h2 className="font-semibold">Bugün için öneriler</h2>
        {recs.slice(0, 4).map((r) => (
          <Link key={r.href + r.text} href={r.href} className="flex items-center justify-between rounded-xl bg-soft px-3 py-2.5 text-sm hover:opacity-90">
            <span>{r.text}</span><span className="text-brand">→</span>
          </Link>
        ))}
        {lastAttempt && (
          <Link href={`/coz?topicId=${lastAttempt.question.topic.id}&count=10`} className="btn-ghost mt-1 w-full">
            ▶ Kaldığın yerden devam et: {lastAttempt.question.topic.name}
          </Link>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">Ders bazında başarı</h2>
        {success.map((s) => {
          const p = pct(s.correct, s.total);
          return (
            <Link key={s.subjectId} href={`/dersler/${s.subjectId}`} className="block space-y-1">
              <div className="flex justify-between text-sm"><span>{name(s.subjectId)}</span>
                <span className="text-muted">{s.total ? `%${p} · ${s.total} soru` : "henüz soru yok"}</span></div>
              <Bar value={s.total ? p : 0} tone={s.total ? toneFor(p) : "brand"} />
            </Link>
          );
        })}
      </section>
    </div>
  );
}
