import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { TopicStatusSelect } from "@/components/TopicStatusSelect";
import { pct, toneFor, toneText } from "@/components/ui";

export default async function Ders({ params }: { params: Promise<{ subjectId: string }> }) {
  const { subjectId } = await params;
  const user = await requireUser();
  const subject = await db.subject.findUnique({
    where: { id: subjectId },
    select: { name: true, topics: { orderBy: { order: "asc" }, select: { id: true, name: true, content: true,
      subtopics: { select: { name: true } }, _count: { select: { questions: { where: { isActive: true } } } },
      progress: { where: { userId: user.id }, select: { status: true } } } } },
  });
  if (!subject) notFound();
  const stats = await db.$queryRaw<{ topicId: string; total: bigint; correct: bigint }[]>`
    SELECT q."topicId", COUNT(*) total, SUM(CASE WHEN a."isCorrect" THEN 1 ELSE 0 END) correct
    FROM "QuestionAttempt" a JOIN "Question" q ON q.id = a."questionId" JOIN "Topic" t ON t.id = q."topicId"
    WHERE a."userId" = ${user.id} AND t."subjectId" = ${subjectId} GROUP BY q."topicId"`;
  const st = new Map(stats.map((s) => [s.topicId, { total: Number(s.total), correct: Number(s.correct) }]));
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div><Link href="/dersler" className="text-xs text-muted">← Dersler</Link><h1 className="h1">{subject.name}</h1></div>
        <Link href={`/coz?subjectId=${subjectId}&count=20`} className="btn-primary">Karışık test</Link>
      </div>
      <ul className="space-y-2">
        {subject.topics.map((t) => {
          const s = st.get(t.id); const p = s ? pct(s.correct, s.total) : null;
          return (
            <li key={t.id} className="card flex flex-wrap items-center justify-between gap-3 !p-3">
              <div className="min-w-0">
                <div className="font-medium">{t.name}</div>
                <div className="text-xs text-muted">
                  {t._count.questions} soru{p !== null && <> · başarı <span className={toneText[toneFor(p)]}>%{p}</span> ({s!.total} çözüm)</>}
                  {t.subtopics.length > 0 && <> · {t.subtopics.map((x) => x.name).join(", ")}</>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <TopicStatusSelect topicId={t.id} value={t.progress[0]?.status ?? "NOT_STARTED"} />
                {t._count.questions > 0 && <Link href={`/coz?topicId=${t.id}&count=10`} className="btn-ghost !px-3 !py-1.5 text-xs">Çöz</Link>}
              </div>
              {t.content && (
                <details className="w-full basis-full">
                  <summary className="cursor-pointer text-xs font-semibold text-brand">📖 Konu anlatımı</summary>
                  <div className="mt-2 space-y-2 text-sm leading-relaxed">{t.content.split(/\n{2,}/).map((para, k) => para.startsWith("## ") ? <h3 key={k} className="font-bold">{para.slice(3)}</h3> : <p key={k} className="whitespace-pre-line">{para}</p>)}</div>
                </details>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
