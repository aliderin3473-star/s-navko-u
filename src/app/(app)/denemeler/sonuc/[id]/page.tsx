import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import type { SubjectScore } from "@/lib/srs";
import { Stat, pct } from "@/components/ui";

export default async function Sonuc({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await requireProfile();
  const r = await db.mockExamResult.findFirst({ where: { id, userId: user.id }, include: { mockExam: { select: { title: true, examId: true } } } });
  if (!r) notFound();
  const [prev, weak] = await Promise.all([
    db.mockExamResult.findFirst({ where: { userId: user.id, mockExam: { examId: r.mockExam.examId }, createdAt: { lt: r.createdAt } }, orderBy: { createdAt: "desc" } }),
    db.$queryRaw<{ id: string; name: string; wrong: bigint }[]>`
      SELECT t.id, t.name, COUNT(*) wrong FROM "QuestionAttempt" a JOIN "Question" q ON q.id = a."questionId" JOIN "Topic" t ON t.id = q."topicId"
      WHERE a."mockResultId" = ${r.id} AND a."userId" = ${user.id} AND NOT a."isCorrect" GROUP BY t.id, t.name ORDER BY wrong DESC LIMIT 5`,
  ]);
  const by = r.bySubject as SubjectScore[];
  const prevBy = new Map(((prev?.bySubject ?? []) as SubjectScore[]).map((s) => [s.subjectId, s.net]));
  const total = r.correct + r.wrong + r.blank;
  const diff = prev ? Math.round((r.net - prev.net) * 100) / 100 : null;
  return (
    <div className="space-y-4">
      <div><Link href="/denemeler" className="text-xs text-muted">← Denemeler</Link><h1 className="h1">{r.mockExam.title} — Sonuç</h1><Link href="/puan" className="text-xs font-semibold text-brand">Tahmini puanımı hesapla →</Link></div>
      <section className="rounded-3xl bg-gradient-to-br from-indigo-600 to-blue-600 p-5 text-white">
        <p className="text-sm text-blue-100">Toplam net</p>
        <p className="text-4xl font-extrabold">{r.net.toLocaleString("tr-TR")}</p>
        {diff !== null && <p className={`text-sm font-semibold ${diff >= 0 ? "text-emerald-300" : "text-red-200"}`}>{diff >= 0 ? "▲" : "▼"} önceki denemeye göre {Math.abs(diff)} net</p>}
        <p className="mt-1 text-xs text-blue-100">Başarı %{pct(r.correct, total)} · Süre {Math.round(r.durationSec / 60)} dk</p>
      </section>
      <div className="grid grid-cols-3 gap-2"><Stat label="Doğru" value={<span className="text-ok">{r.correct}</span>} /><Stat label="Yanlış" value={<span className="text-bad">{r.wrong}</span>} /><Stat label="Boş" value={r.blank} /></div>

      <section className="card overflow-x-auto">
        <h2 className="mb-2 font-semibold">Ders bazında</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-muted"><th className="py-1">Ders</th><th>D</th><th>Y</th><th>B</th><th>Net</th><th>Değişim</th></tr></thead>
          <tbody>{by.map((s) => {
            const p = prevBy.get(s.subjectId); const d = p !== undefined ? Math.round((s.net - p) * 100) / 100 : null;
            return (
              <tr key={s.subjectId} className="border-t border-line"><td className="py-2 font-medium">{s.name}</td><td className="text-ok">{s.correct}</td><td className="text-bad">{s.wrong}</td><td>{s.blank}</td>
                <td className="font-bold">{s.net}</td><td className={d === null ? "text-muted" : d >= 0 ? "text-ok" : "text-bad"}>{d === null ? "—" : `${d >= 0 ? "+" : ""}${d}`}</td></tr>
            );
          })}</tbody>
        </table>
      </section>

      <section className="card space-y-2">
        <h2 className="font-semibold">Eksik konular</h2>
        {!weak.length ? <p className="text-sm text-muted">Bu denemede yanlışın yok. 🎉</p> : weak.map((t) => (
          <Link key={t.id} href={`/coz?topicId=${t.id}&count=10`} className="flex items-center justify-between rounded-xl bg-soft px-3 py-2 text-sm">
            <span>{t.name} <span className="text-xs text-bad">({Number(t.wrong)} yanlış)</span></span><span className="text-xs font-semibold text-brand">Çalış →</span>
          </Link>
        ))}
        {r.wrong > 0 && <p className="text-xs text-muted">Yanlışların yanlış defterine eklendi ve tekrar takvimine alındı.</p>}
      </section>
      <p className="text-center text-xs text-muted">Türkiye geneli sıralama, yeterli ve doğrulanabilir katılımcı verisi oluştuğunda açılacaktır.</p>
    </div>
  );
}
