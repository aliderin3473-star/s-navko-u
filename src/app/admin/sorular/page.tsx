import Link from "next/link";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { allSubjectsTree } from "@/lib/admin-data";
import { toggleQuestionActive } from "@/app/actions/admin";
import { DIFF, ORIGIN } from "@/lib/labels";

const PAGE = 25;
export default async function AdminSorular({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.QuestionWhereInput = {
    ...(sp.topicId ? { topicId: sp.topicId } : sp.subjectId ? { topic: { subjectId: sp.subjectId } } : {}),
    ...(sp.q && { stem: { contains: sp.q, mode: "insensitive" } }),
    ...(sp.durum === "pasif" ? { isActive: false } : sp.durum === "aktif" ? { isActive: true } : {}),
    ...(sp.origin && sp.origin in ORIGIN && { origin: sp.origin as "PAST_EXAM" }),
    ...(sp.raporlu && { reports: { some: { resolved: false } } }),
  };
  const [subjects, rows, total] = await Promise.all([
    allSubjectsTree(),
    db.question.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE,
      select: { id: true, stem: true, isActive: true, difficulty: true, origin: true, topic: { select: { name: true, subject: { select: { name: true } } } }, _count: { select: { attempts: true, reports: { where: { resolved: false } } } } } }),
    db.question.count({ where }),
  ]);
  const qs = (o: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ ...sp, ...o }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="h1">Sorular <span className="text-base font-normal text-muted">({total})</span></h1>
        <div className="flex gap-2"><Link href="/admin/aktar" className="btn-ghost">Toplu aktar</Link><Link href="/admin/sorular/yeni" className="btn-primary">＋ Yeni soru</Link></div></div>
      {sp.kaydedildi && <p role="status" className="text-sm text-ok">Soru kaydedildi.</p>}
      <form className="card grid gap-2 sm:grid-cols-5">
        <input name="q" defaultValue={sp.q} placeholder="Soru metninde ara" className="input sm:col-span-2" aria-label="Ara" />
        <select name="topicId" defaultValue={sp.topicId ?? ""} className="input" aria-label="Konu"><option value="">Tüm konular</option>{subjects.map((s) => <optgroup key={s.id} label={s.name}>{s.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>)}</select>
        <select name="durum" defaultValue={sp.durum ?? ""} className="input" aria-label="Durum"><option value="">Tümü</option><option value="aktif">Aktif</option><option value="pasif">Pasif</option></select>
        <select name="origin" defaultValue={sp.origin ?? ""} className="input" aria-label="Köken"><option value="">Tüm kökenler</option>{Object.entries(ORIGIN).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="raporlu" value="1" defaultChecked={!!sp.raporlu} /> Raporlananlar</label>
        <button className="btn-ghost sm:col-span-4">Filtrele</button>
      </form>
      <div className="card overflow-x-auto !p-0">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted"><tr><th className="p-3">Soru</th><th>Ders / Konu</th><th>Zorluk</th><th>Köken</th><th>Çözüm</th><th>Durum</th><th /></tr></thead>
          <tbody>{rows.map((q) => (
            <tr key={q.id} className="border-t border-line align-top">
              <td className="max-w-xs p-3"><Link href={`/admin/sorular/${q.id}`} className="line-clamp-2 hover:text-brand">{q.stem}</Link>{q._count.reports > 0 && <span className="chip !bg-bad/10 !text-bad">{q._count.reports} rapor</span>}</td>
              <td className="py-3 text-xs">{q.topic.subject.name}<br /><span className="text-muted">{q.topic.name}</span></td>
              <td className="py-3 text-xs">{DIFF[q.difficulty]}</td><td className="py-3 text-xs">{ORIGIN[q.origin]}</td><td className="py-3 text-xs">{q._count.attempts}</td>
              <td className="py-3"><form action={toggleQuestionActive.bind(null, q.id)}><button className={`chip ${q.isActive ? "!bg-ok/15 !text-ok" : ""}`}>{q.isActive ? "Aktif" : "Pasif"}</button></form></td>
              <td className="py-3 pr-3"><Link href={`/admin/sorular/${q.id}`} className="text-xs font-semibold text-brand">Düzenle</Link></td>
            </tr>
          ))}</tbody>
        </table>
        {!rows.length && <p className="p-4 text-center text-sm text-muted">Soru bulunamadı.</p>}
      </div>
      {total > PAGE && <div className="flex items-center justify-between text-sm">
        {page > 1 ? <Link className="btn-ghost" href={qs({ page: String(page - 1) })}>← Önceki</Link> : <span />}<span className="text-muted">{page}/{Math.ceil(total / PAGE)}</span>
        {page * PAGE < total ? <Link className="btn-ghost" href={qs({ page: String(page + 1) })}>Sonraki →</Link> : <span />}</div>}
    </>
  );
}
