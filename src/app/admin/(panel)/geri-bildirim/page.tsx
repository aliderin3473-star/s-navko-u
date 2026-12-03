import Link from "next/link";
import { db } from "@/lib/db";
import { resolveFeedback, resolveReport } from "@/app/actions/admin";

export default async function GeriBildirim() {
  const [reports, feedback] = await Promise.all([
    db.questionReport.findMany({ where: { resolved: false }, orderBy: { createdAt: "desc" }, take: 50, include: { question: { select: { id: true, stem: true } }, user: { select: { email: true } } } }),
    db.feedback.findMany({ where: { resolved: false }, orderBy: { createdAt: "desc" }, take: 50, include: { user: { select: { email: true } } } }),
  ]);
  return (
    <>
      <h1 className="h1">Raporlar & Geri Bildirim</h1>
      <section className="space-y-2"><h2 className="font-semibold">Hatalı soru raporları ({reports.length})</h2>
        {!reports.length && <p className="text-sm text-muted">Açık rapor yok.</p>}
        {reports.map((r) => (
          <div key={r.id} className="card space-y-1 !p-3 text-sm">
            <Link href={`/admin/sorular/${r.question.id}`} className="line-clamp-1 font-medium hover:text-brand">{r.question.stem}</Link>
            <p>“{r.message}”</p><div className="flex items-center justify-between text-xs text-muted"><span>{r.user.email} · {r.createdAt.toLocaleDateString("tr-TR")}</span>
              <span className="flex gap-3"><Link href={`/admin/sorular/${r.question.id}`} className="font-semibold text-brand">Soruyu düzenle</Link><form action={resolveReport.bind(null, r.id)}><button className="font-semibold text-ok">Çözüldü</button></form></span></div>
          </div>))}
      </section>
      <section className="space-y-2"><h2 className="font-semibold">Kullanıcı geri bildirimleri ({feedback.length})</h2>
        {!feedback.length && <p className="text-sm text-muted">Açık geri bildirim yok.</p>}
        {feedback.map((f) => (
          <div key={f.id} className="card space-y-1 !p-3 text-sm"><p className="whitespace-pre-line">{f.message}</p>
            <div className="flex items-center justify-between text-xs text-muted"><span>{f.user.email} · {f.createdAt.toLocaleDateString("tr-TR")}</span><form action={resolveFeedback.bind(null, f.id)}><button className="font-semibold text-ok">Çözüldü</button></form></div></div>))}
      </section>
    </>
  );
}
