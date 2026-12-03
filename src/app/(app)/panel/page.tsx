import Link from "next/link";
import {
  BarChart3, BookOpen, CalendarDays, ChevronRight, Clock, ClipboardList, Flame, Layers, Library, Search, Calculator,
  Play, Sparkles, Target, Timer, Trophy, XCircle, CheckCircle2, BookMarked, CalendarCheck,
} from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { examSubjectIds } from "@/lib/questions";
import { startOfDay, streakDays, subjectSuccess, topicSuccess } from "@/lib/stats";
import { levelFrom, xpFrom } from "@/lib/xp";
import { generateDailyNotificationsThrottled } from "@/lib/notify";
import { Bell } from "lucide-react";
import { pct } from "@/components/ui";

const BAR_COLORS = ["bg-blue-500", "bg-teal-500", "bg-orange-400", "bg-violet-500", "bg-pink-500", "bg-emerald-500"];
const DOT_COLORS = ["bg-blue-500/15 text-blue-600", "bg-teal-500/15 text-teal-600", "bg-orange-400/15 text-orange-500", "bg-violet-500/15 text-violet-600", "bg-pink-500/15 text-pink-600", "bg-emerald-500/15 text-emerald-600"];
const DAYS = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];

export default async function Panel() {
  const { user, profile } = await requireProfile();
  const today = startOfDay();
  const week = new Date(today.getTime() - 6 * 86400000);
  const subjectIds = await examSubjectIds(profile.examId);
  await generateDailyNotificationsThrottled(user.id).catch(() => {});
  const [todayAtt, weekAtt, todaySess, weekSess, subjects, totalTopics, done, dueCount, weakTopics, streak, lastAttempt, lastMock, allAtt, badgePts, daily, unread] = await Promise.all([
    db.questionAttempt.aggregate({ where: { userId: user.id, createdAt: { gte: today } }, _count: true, _sum: { timeSpentSec: true } }),
    db.questionAttempt.aggregate({ where: { userId: user.id, createdAt: { gte: week } }, _count: true, _sum: { timeSpentSec: true } }),
    db.studySession.aggregate({ where: { userId: user.id, createdAt: { gte: today } }, _sum: { minutes: true } }),
    db.studySession.aggregate({ where: { userId: user.id, createdAt: { gte: week } }, _sum: { minutes: true } }),
    db.subject.findMany({ where: { id: { in: subjectIds } }, select: { id: true, name: true } }),
    db.topic.count({ where: { subjectId: { in: subjectIds } } }),
    db.learningProgress.count({ where: { userId: user.id, status: "DONE", topic: { subjectId: { in: subjectIds } } } }),
    db.wrongAnswer.count({ where: { userId: user.id, mastered: false, nextReviewAt: { lte: new Date() } } }),
    topicSuccess(user.id, 3),
    streakDays(user.id),
    db.questionAttempt.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, select: { question: { select: { topic: { select: { id: true, name: true } } } } } }),
    db.mockExamResult.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { mockExam: { select: { title: true } } } }),
    db.questionAttempt.groupBy({ by: ["isCorrect"], where: { userId: user.id }, _count: true }),
    db.userAchievement.findMany({ where: { userId: user.id }, select: { achievement: { select: { points: true } } } }),
    db.$queryRaw<{ d: Date; total: bigint; correct: bigint }[]>`
      SELECT date_trunc('day', "createdAt") d, COUNT(*) total, SUM(CASE WHEN "isCorrect" THEN 1 ELSE 0 END) correct
      FROM "QuestionAttempt" WHERE "userId" = ${user.id} AND "createdAt" >= ${week} GROUP BY 1`,
    db.notification.count({ where: { userId: user.id, readAt: null } }),
  ]);
  const success = await subjectSuccess(user.id, subjectIds);
  subjects.sort((a, b) => subjectIds.indexOf(a.id) - subjectIds.indexOf(b.id));

  const totalAtt = allAtt.reduce((s, r) => s + r._count, 0);
  const totalCorrect = allAtt.find((r) => r.isCorrect)?._count ?? 0;
  const xp = xpFrom(totalAtt, totalCorrect, badgePts.reduce((s, b) => s + b.achievement.points, 0));
  const lvl = levelFrom(xp);
  const solvedToday = todayAtt._count;
  const goalPct = pct(solvedToday, profile.dailyGoalQuestions);
  const minutesToday = Math.round((todayAtt._sum.timeSpentSec ?? 0) / 60) + (todaySess._sum.minutes ?? 0);
  const minutesWeek = Math.round((weekAtt._sum.timeSpentSec ?? 0) / 60) + (weekSess._sum.minutes ?? 0);
  const daysLeft = profile.examDate ? Math.max(0, Math.ceil((profile.examDate.getTime() - Date.now()) / 86400000)) : null;
  const name = (id: string) => subjects.find((s) => s.id === id)?.name ?? "";
  const week7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(week.getTime() + i * 86400000);
    const row = daily.find((r) => startOfDay(new Date(r.d)).getTime() === d.getTime());
    return { label: DAYS[d.getDay()], total: Number(row?.total ?? 0), p: row ? pct(Number(row.correct), Number(row.total)) : 0, today: i === 6 };
  });

  // Akıllı koç önerileri (kural tabanlı; AI aşamasında kişisel analizle zenginleşecek)
  const recs: { text: string; href: string }[] = [];
  if (dueCount) recs.push({ text: `${dueCount} yanlış sorunun tekrar zamanı geldi. Unutmadan pekiştirelim.`, href: "/coz?mode=review&count=20" });
  for (const t of weakTopics) recs.push({ text: `"${t.name}" konusunda ${t.wrong} yanlışın var. Bu konuyu tekrar etmeni öneriyorum.`, href: `/coz?topicId=${t.topicId}&count=10` });
  for (const id of profile.weakSubjects.slice(0, 2)) if (name(id)) recs.push({ text: `Zayıf dersin ${name(id)}. 10 soruluk kısa bir testle başlayalım.`, href: `/coz?subjectId=${id}&count=10` });
  if (!recs.length) recs.push({ text: "Güne 10 soruluk karışık bir testle başla, seviyeni birlikte ölçelim.", href: "/coz?count=10" });

  const quick = [
    { href: "/dersler", label: "Tüm Dersler", Icon: BookOpen, c: "from-blue-500 to-blue-600" },
    { href: "/sorular", label: "Soru Bankası", Icon: Target, c: "from-violet-500 to-purple-600" },
    { href: "/yanlislar", label: "Yanlış Defteri", Icon: XCircle, c: "from-rose-500 to-red-500" },
    { href: "/notlar", label: "Not Defteri", Icon: BookMarked, c: "from-amber-400 to-orange-500" },
    { href: "/denemeler", label: "Denemeler", Icon: ClipboardList, c: "from-sky-500 to-blue-600" },
    { href: "/program", label: "Çalışma Programı", Icon: CalendarCheck, c: "from-emerald-500 to-green-600" },
    { href: "/istatistik", label: "İstatistikler", Icon: BarChart3, c: "from-teal-500 to-emerald-600" },
    { href: "/analiz", label: "Eksik Analizi", Icon: Search, c: "from-rose-500 to-pink-600" },
    { href: "/puan", label: "Puan Hesapla", Icon: Calculator, c: "from-cyan-500 to-sky-600" },
    { href: "/kartlar", label: "Flashcard", Icon: Layers, c: "from-indigo-500 to-blue-600" },
    { href: "/kutuphane", label: "Kütüphane", Icon: Library, c: "from-fuchsia-500 to-purple-600" },
    { href: "/odak", label: "Pomodoro", Icon: Timer, c: "from-orange-500 to-amber-500" },
  ];

  return (
    <div className="space-y-4">
      {/* HERO */}
      <section className="hero-bg -mx-4 -mt-5 space-y-4 rounded-b-[32px] px-4 pb-5 pt-6 text-white md:mx-0 md:mt-0 md:rounded-[32px] md:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Merhaba {user.name.split(" ")[0]}! 👋</h1>
            <p className="text-sm text-blue-100/90">Hedefine ulaşman için bugün de buradayız.</p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/rozetler" className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold" title="Toplam XP">
              <span className="grid size-5 place-items-center rounded-full bg-amber-400 text-[11px] text-amber-900">★</span>{xp.toLocaleString("tr-TR")}
            </Link>
            <Link href="/bildirimler" aria-label={`Bildirimler${unread ? ` (${unread} okunmamış)` : ""}`} className="glass relative grid size-9 place-items-center rounded-full">
              <Bell size={18} />{unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold">{unread}</span>}
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-[1.15fr_1fr] gap-3">
          <Link href="/profil" className="flex items-center gap-3 rounded-2xl bg-white p-3 text-slate-900 shadow-lg">
            <CalendarDays className="shrink-0 text-blue-600" size={30} />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">{profile.exam.name} sınavına</p>
              {daysLeft !== null
                ? <p className="text-2xl font-extrabold leading-tight text-indigo-900">{daysLeft} <span className="text-base text-blue-600">gün kaldı</span></p>
                : <p className="text-sm font-semibold text-blue-600">Sınav tarihini ekle →</p>}
            </div>
          </Link>
          <Link href="/rozetler" className="glass flex items-center gap-3 rounded-2xl p-3">
            <Trophy className="shrink-0 text-amber-300" size={30} />
            <div className="min-w-0 flex-1">
              <p className="font-bold">Seviye {lvl.level}</p>
              <div className="my-1 h-2 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-400" style={{ width: `${pct(lvl.into, lvl.need)}%` }} /></div>
              <p className="text-[11px] text-blue-100">{lvl.into} / {lvl.need} XP</p>
            </div>
          </Link>
        </div>

        <div className="grid grid-cols-[1.5fr_1fr] gap-3">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 p-3.5 shadow-lg ring-1 ring-white/20">
            <div className="flex items-center justify-between text-sm font-semibold"><span className="flex items-center gap-1.5"><Target size={16} /> Günlük Hedef</span>
              {goalPct >= 100 ? <CheckCircle2 className="text-emerald-300" size={20} /> : <span>%{goalPct}</span>}</div>
            <p className="my-1 text-2xl font-extrabold">{solvedToday}<span className="text-base font-semibold text-blue-100"> / {profile.dailyGoalQuestions} soru</span></p>
            <div className="h-2.5 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-green-300" style={{ width: `${Math.min(goalPct, 100)}%` }} /></div>
          </div>
          <div className="flex flex-col justify-center rounded-2xl bg-white p-3.5 text-slate-900 shadow-lg">
            <p className="flex items-center gap-1 text-sm font-semibold"><Flame className="text-orange-500" size={18} /> Çalışma Serisi</p>
            <p className="text-2xl font-extrabold text-indigo-900">{streak} <span className="text-base">gün</span></p>
          </div>
        </div>
      </section>

      {/* İSTATİSTİK KUTULARI */}
      <section className="grid grid-cols-4 gap-2">
        {[
          { Icon: Layers, l: "Çözülen Soru", v: totalAtt, s: solvedToday ? `+${solvedToday} bugün` : null, c: "text-blue-600" },
          { Icon: Clock, l: "Bu Hafta", v: `${Math.floor(minutesWeek / 60)}sa ${minutesWeek % 60}dk`, s: minutesToday ? `+${minutesToday}dk bugün` : null, c: "text-sky-500" },
          { Icon: BookOpen, l: "Tamamlanan", v: `${done}/${totalTopics}`, s: "konu", c: "text-indigo-500" },
          { Icon: BarChart3, l: "Genel Başarı", v: totalAtt ? `%${pct(totalCorrect, totalAtt)}` : "—", s: null, c: "text-violet-500" },
        ].map(({ Icon, l, v, s, c }) => (
          <div key={l} className="card flex flex-col items-center !p-2.5 text-center">
            <Icon size={20} className={c} />
            <p className="mt-1 text-[10.5px] leading-tight text-muted">{l}</p>
            <p className="text-[15px] font-extrabold leading-tight">{v}</p>
            {s && <p className="text-[10px] font-semibold text-ok">{s}</p>}
          </div>
        ))}
      </section>

      {/* AKILLI KOÇ */}
      <Link href={recs[0].href} className="relative flex items-center gap-3 overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 p-4 text-white shadow-lg">
        <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15 text-3xl">🤖</div>
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold"><Sparkles size={12} /> Akıllı Koçun</span>
          <p className="mt-1 text-sm leading-snug">{recs[0].text}</p>
        </div>
        <ChevronRight className="shrink-0" />
      </Link>
      {recs.length > 1 && (
        <div className="space-y-1.5">
          {recs.slice(1, 4).map((r) => (
            <Link key={r.href + r.text} href={r.href} className="card flex items-center justify-between gap-2 !px-3 !py-2.5 text-sm">
              <span className="min-w-0">{r.text}</span><ChevronRight size={16} className="shrink-0 text-brand" />
            </Link>
          ))}
        </div>
      )}
      {lastAttempt && (
        <Link href={`/coz?topicId=${lastAttempt.question.topic.id}&count=10`} className="card flex items-center gap-3 !p-3">
          <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white"><Play size={18} fill="currentColor" /></span>
          <div className="min-w-0 flex-1"><p className="text-xs text-muted">Kaldığın yerden devam et</p><p className="truncate font-semibold">{lastAttempt.question.topic.name}</p></div>
          <ChevronRight size={18} className="text-muted" />
        </Link>
      )}

      {/* HIZLI ERİŞİM */}
      <section className="grid grid-cols-4 gap-2 sm:grid-cols-6">
        {quick.map(({ href, label, Icon, c }) => {
          const inner = (
            <>
              <span className={`grid size-10 place-items-center rounded-xl bg-gradient-to-br ${c} text-white shadow-md`}><Icon size={20} /></span>
              <span className="text-center text-[10.5px] font-semibold leading-tight">{label}</span>
              {!href && <span className="absolute right-1 top-1 rounded-full bg-soft px-1.5 text-[8.5px] font-semibold text-muted">Yakında</span>}
            </>
          );
          const cls = "card relative flex flex-col items-center gap-1.5 !px-1 !py-2.5";
          return href
            ? <Link key={label} href={href} className={`${cls} hover:border-brand`}>{inner}</Link>
            : <div key={label} aria-disabled className={`${cls} opacity-55`}>{inner}</div>;
        })}
      </section>

      {/* DERS BAŞARI + HAFTALIK */}
      <section className="grid gap-3 sm:grid-cols-2">
        <div className="card space-y-2.5">
          <div className="flex items-center justify-between"><h2 className="font-bold">Ders Başarı Oranları</h2><Link href="/dersler" className="text-xs font-semibold text-brand">Tüm dersler →</Link></div>
          {success.map((s, i) => {
            const p = pct(s.correct, s.total);
            return (
              <Link key={s.subjectId} href={`/dersler/${s.subjectId}`} className="flex items-center gap-2 text-sm">
                <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-bold ${DOT_COLORS[i % 6]}`}>{name(s.subjectId)[0]}</span>
                <span className="w-24 truncate">{name(s.subjectId)}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-soft"><div className={`h-full rounded-full ${BAR_COLORS[i % 6]}`} style={{ width: `${s.total ? p : 0}%` }} /></div>
                <span className="w-9 text-right text-xs font-semibold">{s.total ? `%${p}` : "—"}</span>
              </Link>
            );
          })}
        </div>
        <div className="card">
          <h2 className="mb-3 font-bold">Haftalık İlerleme <span className="text-xs font-normal text-muted">(doğru oranı)</span></h2>
          <div className="flex h-32 items-end justify-between gap-1.5">
            {week7.map((d, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1" title={`${d.total} soru`}>
                <span className="text-[10px] font-semibold text-muted">{d.total ? `%${d.p}` : ""}</span>
                <div className={`w-full rounded-t-lg ${d.today ? "bg-gradient-to-t from-emerald-500 to-green-400" : d.total ? "bg-gradient-to-t from-blue-400 to-indigo-300" : "bg-soft"}`}
                  style={{ height: `${d.total ? Math.max(d.p, 8) : 6}%` }} />
                <span className={`text-[10px] ${d.today ? "font-bold" : "text-muted"}`}>{d.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SON DENEME */}
      <Link href="/denemeler" className="card flex items-center gap-3">
        <span className="text-3xl">🏁</span>
        <div className="flex-1">
          <p className="font-bold">Son Deneme Sonucum</p>
          {lastMock ? <><p className="text-xs text-muted">{lastMock.mockExam.title}</p><p className="text-xl font-extrabold text-brand">Net: {lastMock.net.toLocaleString("tr-TR")}</p></>
            : <p className="text-sm text-muted">Henüz deneme çözmedin. Hemen bir tane başlat →</p>}
        </div>
        <ChevronRight className="text-muted" size={18} />
      </Link>
    </div>
  );
}
