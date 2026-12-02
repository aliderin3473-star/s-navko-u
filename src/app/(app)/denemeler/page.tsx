import Link from "next/link";
import { ClipboardList, ChevronRight } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { createMock } from "@/app/actions/mock";

export default async function Denemeler({ searchParams }: { searchParams: Promise<{ hata?: string }> }) {
  const { hata } = await searchParams;
  const { user, profile } = await requireProfile();
  const [mocks, results] = await Promise.all([
    db.mockExam.findMany({ where: { examId: profile.examId, OR: [{ ownerId: null }, { ownerId: user.id }] }, orderBy: { createdAt: "desc" }, take: 30,
      include: { _count: { select: { questions: true } }, results: { where: { userId: user.id }, select: { id: true }, take: 1 } } }),
    db.mockExamResult.findMany({ where: { userId: user.id, mockExam: { examId: profile.examId } }, orderBy: { createdAt: "desc" }, take: 10, include: { mockExam: { select: { title: true } } } }),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="h1">Deneme Sınavları</h1>
      <form action={createMock} className="card flex flex-wrap items-end gap-2 bg-gradient-to-r from-indigo-600 to-blue-600 text-white">
        <div className="min-w-0 flex-1"><p className="font-semibold">Yeni kişisel deneme</p><p className="text-xs text-blue-100">Derslerden dengeli soru seçilir, süre sınav formatına göre ayarlanır.</p></div>
        <label className="text-xs">Soru sayısı<input name="count" type="number" min={5} max={120} defaultValue={20} className="input mt-1 !w-24 !text-fg" /></label>
        <button className="btn bg-white text-indigo-700">Oluştur</button>
      </form>
      {hata === "soru-yok" && <p role="alert" className="text-sm text-bad">Bu sınav için yeterli soru bulunamadı.</p>}
      {hata === "kota" && <p role="alert" className="text-sm text-bad">Ücretsiz planda haftada 2 kişisel deneme oluşturabilirsin. <Link href="/abonelik" className="font-semibold text-brand">Premium&apos;a göz at →</Link></p>}

      <section className="space-y-2">
        <h2 className="font-semibold">Denemeler</h2>
        {!mocks.length && <p className="text-sm text-muted">Henüz deneme yok.</p>}
        {mocks.map((m) => (
          <Link key={m.id} href={m.results.length ? `/denemeler/sonuc/${m.results[0].id}` : `/denemeler/${m.id}`} className="card flex items-center gap-3 !p-3">
            <ClipboardList className="text-brand" size={22} />
            <div className="min-w-0 flex-1"><p className="font-medium">{m.title} {!m.ownerId && <span className="chip">Resmi</span>}</p>
              <p className="text-xs text-muted">{m._count.questions} soru · {m.durationMin} dk</p></div>
            <span className={`text-xs font-semibold ${m.results.length ? "text-ok" : "text-brand"}`}>{m.results.length ? "Sonuç" : "Başla"}</span><ChevronRight size={16} className="text-muted" />
          </Link>
        ))}
      </section>

      {results.length > 0 && (
        <section className="card space-y-2">
          <h2 className="font-semibold">Net gelişimi</h2>
          <div className="flex h-28 items-end gap-2">
            {[...results].reverse().map((r) => {
              const max = Math.max(...results.map((x) => x.correct + x.wrong + x.blank), 1);
              return (
                <Link key={r.id} href={`/denemeler/sonuc/${r.id}`} className="flex flex-1 flex-col items-center gap-1" title={r.mockExam.title}>
                  <span className="text-[10px] font-semibold">{r.net}</span>
                  <div className="w-full rounded-t-lg bg-gradient-to-t from-indigo-500 to-blue-400" style={{ height: `${Math.max(4, (Math.max(r.net, 0) / max) * 100)}%` }} />
                  <span className="text-[10px] text-muted">{r.createdAt.toLocaleDateString("tr-TR", { day: "numeric", month: "short" })}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
