import { db } from "@/lib/db";
import { broadcast } from "@/app/actions/admin";
export default async function Bildirim({ searchParams }: { searchParams: Promise<{ gonderildi?: string }> }) {
  const { gonderildi } = await searchParams;
  const exams = await db.exam.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <h1 className="h1">Bildirim Gönder</h1>
      {gonderildi && <p role="status" className="card !border-ok text-sm text-ok">{gonderildi} öğrenciye gönderildi.</p>}
      <form action={broadcast} className="card space-y-2">
        <select name="examId" className="input" aria-label="Hedef kitle"><option value="">Tüm öğrenciler</option>{exams.map((e) => <option key={e.id} value={e.id}>{e.name} öğrencileri</option>)}</select>
        <input name="title" required maxLength={120} placeholder="Başlık" className="input" aria-label="Başlık" />
        <textarea name="body" required maxLength={500} rows={3} placeholder="Mesaj" className="input" aria-label="Mesaj" />
        <input name="href" placeholder="Bağlantı (opsiyonel, örn. /denemeler)" className="input" aria-label="Bağlantı" />
        <button className="btn-primary w-full">Gönder</button>
      </form>
    </>
  );
}
