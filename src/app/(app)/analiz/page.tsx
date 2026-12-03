import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { examSubjectIds } from "@/lib/questions";
import { analyze, type Level } from "@/lib/analysis";
import { REASONS } from "@/lib/labels";
import { Bar, pct, toneFor } from "@/components/ui";

const LV: Record<Level, [string, string]> = {
  KRITIK: ["Kritik eksik", "bg-red-500/15 text-bad"], GELISTIR: ["Geliştirilmeli", "bg-amber-500/15 text-warn"],
  IYI: ["İyi", "bg-emerald-500/15 text-ok"], AZ_VERI: ["Az veri", "bg-soft text-muted"],
};

export default async function Analiz() {
  const { user, profile } = await requireProfile();
  const ids = await examSubjectIds(profile.examId);
  const [subjects, stats, wrongs] = await Promise.all([
    db.subject.findMany({ where: { id: { in: ids } }, select: { id: true, name: true,
      topics: { orderBy: { order: "asc" }, select: { id: true, name: true, content: true, _count: { select: { resources: { where: { OR: [{ userId: null }, { userId: user.id }] } } } } } } } }),
    db.$queryRaw<{ topicId: string; total: bigint; correct: bigint }[]>`
      SELECT q."topicId", COUNT(*) total, SUM(CASE WHEN a."isCorrect" THEN 1 ELSE 0 END) correct
      FROM "QuestionAttempt" a JOIN "Question" q ON q.id = a."questionId" WHERE a."userId" = ${user.id} GROUP BY q."topicId"`,
    db.wrongAnswer.findMany({ where: { userId: user.id }, select: { reason: true, mastered: true, question: { select: { topicId: true } } } }),
  ]);
  const st = new Map(stats.map((s) => [s.topicId, { total: Number(s.total), correct: Number(s.correct) }]));
  const active = new Map<string, number>();
  for (const w of wrongs) if (!w.mastered) active.set(w.question.topicId, (active.get(w.question.topicId) ?? 0) + 1);
  const topicMeta = new Map(subjects.flatMap((s) => s.topics.map((t) => [t.id, { ...t, subjectId: s.id, subject: s.name }] as const)));
  const { topics, weak } = analyze([...topicMeta.values()].map((t) => ({ topicId: t.id, name: t.name, subjectId: t.subjectId,
    ...(st.get(t.id) ?? { total: 0, correct: 0 }), activeWrong: active.get(t.id) ?? 0 })));

  const reasons = new Map<string, number>();
  for (const w of wrongs) if (w.reason && topicMeta.has(w.question.topicId)) reasons.set(w.reason, (reasons.get(w.reason) ?? 0) + 1);
  const reasonTotal = [...reasons.values()].reduce((a, b) => a + b, 0);
  const topReason = [...reasons.entries()].sort((a, b) => b[1] - a[1])[0];
  const solved = topics.reduce((s, t) => s + t.total, 0);

  return (
    <div className="space-y-4">
      <div><Link href="/istatistik" className="text-xs text-muted">← İstatistikler</Link><h1 className="h1">Eksik Analizi</h1>
        <p className="text-sm text-muted">Çözdüğün sorulara ve yanlışlarına göre hangi derste, hangi konuda eksiğin olduğunu gösterir.</p></div>

      {!solved ? <div className="card text-center text-sm text-muted">Analiz için önce birkaç soru çöz. <Link href="/sorular" className="text-brand">Soru çöz →</Link></div> : <>
      <section className="card space-y-2">
        <h2 className="font-semibold">Öncelikli eksiklerin</h2>
        {!weak.length && <p className="text-sm text-muted">Şu an belirgin bir eksik görünmüyor. Böyle devam!</p>}
        <ol className="space-y-2">
          {weak.slice(0, 8).map((t, i) => { const m = topicMeta.get(t.topicId)!; const [lbl, cls] = LV[t.level]; return (
            <li key={t.topicId} className="rounded-2xl border border-line p-3" data-testid="weak-topic">
              <div className="flex items-start gap-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-brand-fg">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{t.name} <span className="text-xs text-muted">· {m.subject}</span></p>
                  <p className="text-xs text-muted">%{pct(t.correct, t.total)} başarı · {t.total - t.correct}/{t.total} yanlış{t.activeWrong > 0 && ` · defterde ${t.activeWrong} soru`}</p>
                </div>
                <span className={`chip shrink-0 !text-[11px] ${cls}`}>{lbl}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                <Link href={`/coz?topicId=${t.topicId}&count=10`} className="btn-primary !px-3 !py-1.5 !text-xs">10 soru çöz</Link>
                {m.content && <Link href={`/dersler/${m.subjectId}#t-${t.topicId}`} className="btn-ghost !px-3 !py-1.5 !text-xs">Konu anlatımı</Link>}
                {m._count.resources > 0 && <Link href={`/kutuphane?topicId=${t.topicId}`} className="btn-ghost !px-3 !py-1.5 !text-xs">Not ve videolar ({m._count.resources})</Link>}
                {t.activeWrong > 0 && <Link href="/yanlislar" className="btn-ghost !px-3 !py-1.5 !text-xs">Yanlışları tekrar et</Link>}
              </div>
            </li>
          ); })}
        </ol>
      </section>

      {reasonTotal > 0 && (
        <section className="card space-y-2">
          <h2 className="font-semibold">Yanlış nedenlerin</h2>
          {[...reasons.entries()].sort((a, b) => b[1] - a[1]).map(([r, n]) => (
            <div key={r} className="space-y-1"><div className="flex justify-between text-sm"><span>{REASONS[r as keyof typeof REASONS]}</span><span className="text-muted">{n} · %{pct(n, reasonTotal)}</span></div><Bar value={pct(n, reasonTotal)} tone="warn" /></div>
          ))}
          {topReason && <p className="text-xs text-muted">En sık neden: <b>{REASONS[topReason[0] as keyof typeof REASONS]}</b>. {topReason[0] === "KNOWLEDGE" || topReason[0] === "CONCEPT" ? "Soru çözmeden önce konu anlatımı ve notlara dön." : topReason[0] === "TIME" ? "Süreli denemelerle hız çalış." : "Soruyu okurken anahtar kelimelerin altını çiz, şıkları elemeden işaretleme."}</p>}
        </section>
      )}

      <section className="space-y-2">
        <h2 className="font-semibold">Ders ders durumun</h2>
        {subjects.map((s) => { const ts = topics.filter((t) => t.subjectId === s.id); const tot = ts.reduce((a, t) => a + t.total, 0), cor = ts.reduce((a, t) => a + t.correct, 0);
          const untouched = ts.filter((t) => !t.total).length; const p = pct(cor, tot);
          return (
            <details key={s.id} className="card" open={ts.some((t) => t.level === "KRITIK")}>
              <summary className="cursor-pointer list-none">
                <div className="flex justify-between text-sm"><span className="font-semibold">{s.name}</span><span className="text-muted">{tot ? `%${p} · ${tot} soru` : "henüz çözülmedi"}</span></div>
                <div className="mt-1"><Bar value={tot ? p : 0} tone={tot ? toneFor(p) : "brand"} /></div>
                {untouched > 0 && <p className="mt-1 text-xs text-muted">{untouched} konuda hiç soru çözmedin.</p>}
              </summary>
              <ul className="mt-3 space-y-1.5">
                {ts.map((t) => { const [lbl, cls] = t.total ? LV[t.level] : ["Çalışılmadı", "bg-soft text-muted"]; return (
                  <li key={t.topicId} className="flex items-center gap-2 text-sm">
                    <span className="min-w-0 flex-1 truncate">{t.name}</span>
                    <span className="text-xs text-muted">{t.total ? `${t.correct}/${t.total}` : ""}</span>
                    <span className={`chip !text-[11px] ${cls}`}>{lbl}</span>
                  </li>
                ); })}
              </ul>
            </details>
          ); })}
      </section></>}
    </div>
  );
}
