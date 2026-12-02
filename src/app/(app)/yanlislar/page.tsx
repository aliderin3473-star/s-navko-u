import Link from "next/link";
import { Prisma, WrongReason } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { REASONS } from "@/lib/labels";
import { MASTER_STREAK } from "@/lib/srs";

const PAGE = 20;
const fmt = (d: Date) => d.toLocaleDateString("tr-TR", { day: "numeric", month: "short" });

export default async function Yanlislar({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const tab = sp.tab === "learned" ? "learned" : sp.tab === "all" ? "all" : "due";
  const page = Math.max(1, Number(sp.page) || 1);
  const reason = Object.values(WrongReason).includes(sp.reason as WrongReason) ? (sp.reason as WrongReason) : undefined;
  const where: Prisma.WrongAnswerWhereInput = {
    userId: user.id, ...(reason && { reason }),
    ...(tab === "learned" ? { mastered: true } : { mastered: false }),
    ...(tab === "due" && { nextReviewAt: { lte: new Date() } }),
  };
  const [rows, total, dueCount, reasonStats] = await Promise.all([
    db.wrongAnswer.findMany({
      where, orderBy: tab === "learned" ? { lastReviewAt: "desc" } : { nextReviewAt: "asc" }, skip: (page - 1) * PAGE, take: PAGE,
      include: { question: { select: { stem: true, options: { select: { id: true, label: true, isCorrect: true } }, topic: { select: { name: true, subject: { select: { name: true } } } } } } },
    }),
    db.wrongAnswer.count({ where }),
    db.wrongAnswer.count({ where: { userId: user.id, mastered: false, nextReviewAt: { lte: new Date() } } }),
    db.wrongAnswer.groupBy({ by: ["reason"], where: { userId: user.id, mastered: false }, _count: true }),
  ]);
  const q = (o: Record<string, string | number | undefined>) => "?" + new URLSearchParams(Object.entries({ tab, reason, ...o }).filter(([, v]) => v !== undefined && v !== "") as [string, string][]).toString();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="h1">Yanlış Defteri</h1>
        {dueCount > 0 && <Link href={`/coz?mode=review&count=${Math.min(dueCount, 50)}`} className="btn-primary">Tekrar et ({dueCount})</Link>}
      </div>
      <p className="text-sm text-muted">Bir soru, aralıklı tekrarlarda art arda {MASTER_STREAK} kez doğru çözülünce &quot;öğrenildi&quot; sayılır.</p>

      <div className="flex gap-1 rounded-xl bg-soft p-1 text-sm">
        {([["due", "Tekrar zamanı"], ["all", "Tüm aktif"], ["learned", "Öğrenilenler"]] as const).map(([k, l]) => (
          <Link key={k} href={q({ tab: k, page: undefined })} className={`flex-1 rounded-lg py-1.5 text-center ${tab === k ? "bg-card font-semibold shadow-sm" : "text-muted"}`}>{l}</Link>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Link href={q({ reason: undefined, page: undefined })} className={`rounded-full border px-2.5 py-1 text-xs ${!reason ? "border-brand text-brand" : "border-line"}`}>Tüm nedenler</Link>
        {(Object.keys(REASONS) as WrongReason[]).map((r) => (
          <Link key={r} href={q({ reason: r, page: undefined })} className={`rounded-full border px-2.5 py-1 text-xs ${reason === r ? "border-brand text-brand" : "border-line"}`}>
            {REASONS[r]} ({reasonStats.find((s) => s.reason === r)?._count ?? 0})
          </Link>
        ))}
      </div>

      {!rows.length && <div className="card text-center text-sm text-muted">{tab === "due" ? "Şu an tekrar zamanı gelen soru yok 🎉" : "Burada henüz soru yok."}</div>}
      <ul className="space-y-2">
        {rows.map((w) => {
          const lab = (ids: string[]) => w.question.options.filter((o) => ids.includes(o.id)).map((o) => o.label).join(", ") || "—";
          const correct = w.question.options.filter((o) => o.isCorrect).map((o) => o.id);
          return (
            <li key={w.id} className="card space-y-2 !p-3">
              <div className="flex flex-wrap gap-1.5"><span className="chip">{w.question.topic.subject.name}</span><span className="chip">{w.question.topic.name}</span>
                {w.reason && <span className="chip !bg-bad/10 !text-bad">{REASONS[w.reason]}</span>}</div>
              <p className="line-clamp-2 text-sm">{w.question.stem}</p>
              <div className="grid grid-cols-2 gap-x-3 text-xs text-muted sm:grid-cols-4">
                <span>Verdiğin: <b className="text-bad">{lab(w.givenAnswer)}</b></span><span>Doğru: <b className="text-ok">{lab(correct)}</b></span>
                <span>İlk yanlış: {fmt(w.createdAt)}</span><span>Tekrar: {w.reviewCount}× {w.lastReviewAt && `(son ${fmt(w.lastReviewAt)})`}</span>
                <span>Seri: {w.streak}/{MASTER_STREAK}</span>{!w.mastered && <span>Sıradaki: {fmt(w.nextReviewAt)}</span>}
              </div>
            </li>
          );
        })}
      </ul>
      {total > PAGE && (
        <div className="flex justify-between">
          {page > 1 ? <Link className="btn-ghost" href={q({ page: page - 1 })}>← Önceki</Link> : <span />}
          {page * PAGE < total && <Link className="btn-ghost" href={q({ page: page + 1 })}>Sonraki →</Link>}
        </div>
      )}
    </div>
  );
}
