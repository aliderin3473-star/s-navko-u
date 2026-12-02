import { db } from "@/lib/db";
import { allSubjectsTree } from "@/lib/admin-data";
import { addPlatformResource, deletePlatformResource } from "@/app/actions/admin";
export default async function Kaynaklar() {
  const [subjects, items] = await Promise.all([allSubjectsTree(), db.resource.findMany({ where: { userId: null }, orderBy: { createdAt: "desc" }, take: 100, include: { topic: { select: { name: true } }, file: { select: { id: true } } } })]);
  return (
    <>
      <h1 className="h1">Platform Kaynakları</h1>
      <p className="text-sm text-muted">Buraya eklenen PDF, video ve ses kaynakları tüm öğrencilerin kütüphanesinde görünür. Telif hakkına sahip olduğunuz içerikleri yükleyin.</p>
      <form action={addPlatformResource} className="card grid gap-2 sm:grid-cols-2">
        <input name="title" required placeholder="Başlık" className="input" aria-label="Başlık" />
        <select name="topicId" className="input" aria-label="Konu"><option value="">Konu (opsiyonel)</option>{subjects.map((s) => <optgroup key={s.id} label={s.name}>{s.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>)}</select>
        <input name="file" type="file" accept=".pdf,.mp3,.mp4,.png,.jpg,.jpeg,.webp" className="input" aria-label="Dosya" /><input name="url" type="url" placeholder="…veya https bağlantı" className="input" aria-label="Bağlantı" />
        <button className="btn-primary sm:col-span-2">Ekle</button>
      </form>
      <ul className="space-y-2">{items.map((r) => (
        <li key={r.id} className="card flex items-center justify-between !p-3 text-sm"><a href={r.file ? `/api/files/${r.file.id}` : r.url!} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate">{r.title} <span className="text-xs text-muted">· {r.kind}{r.topic && ` · ${r.topic.name}`}</span></a>
          <form action={deletePlatformResource.bind(null, r.id)}><button className="text-xs text-muted hover:text-bad">Sil</button></form></li>))}</ul>
    </>
  );
}
