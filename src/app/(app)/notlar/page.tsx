import Link from "next/link";
import { Prisma } from "@prisma/client";
import { Star, Trash2, Pencil, Search } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { getExamTopics } from "@/lib/exams";
import { TopicSelect } from "@/components/TopicSelect";
import { deleteNote, saveNote, toggleImportant } from "@/app/actions/notes";

export default async function Notlar({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { user, profile } = await requireProfile();
  const subjects = await getExamTopics(profile.examId);
  const where: Prisma.NoteWhereInput = {
    userId: user.id,
    ...(sp.topicId && { topicId: sp.topicId }),
    ...(sp.onemli && { important: true }),
    ...(sp.q && { OR: [{ title: { contains: sp.q, mode: "insensitive" } }, { body: { contains: sp.q, mode: "insensitive" } }] }),
  };
  const [notes, editing] = await Promise.all([
    db.note.findMany({ where, orderBy: [{ important: "desc" }, { updatedAt: "desc" }], take: 50, include: { topic: { select: { name: true } } } }),
    sp.edit ? db.note.findFirst({ where: { id: sp.edit, userId: user.id } }) : null,
  ]);
  return (
    <div className="space-y-4">
      <h1 className="h1">Not Defteri</h1>
      <details className="card" open={!!editing || sp.yeni !== undefined}>
        <summary className="cursor-pointer text-sm font-semibold">{editing ? "Notu düzenle" : "＋ Yeni not"}</summary>
        <form action={saveNote} className="mt-3 space-y-2">
          {editing && <input type="hidden" name="id" value={editing.id} />}
          <input name="title" required maxLength={200} defaultValue={editing?.title} placeholder="Başlık" className="input" aria-label="Başlık" />
          <TopicSelect subjects={subjects} defaultValue={editing?.topicId} />
          <textarea name="body" rows={6} defaultValue={editing?.body} placeholder="Notun… (önemli yerleri **iki yıldız** arasına alabilirsin)" className="input" aria-label="Not içeriği" />
          <label className="label" htmlFor="images">Görsel ekle (PNG/JPG/WEBP, en fazla 5)</label>
          <input id="images" name="images" type="file" accept="image/png,image/jpeg,image/webp" multiple className="input" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="important" defaultChecked={editing?.important} /> Önemli olarak işaretle</label>
          <div className="flex gap-2"><button className="btn-primary flex-1">Kaydet</button>{editing && <Link href="/notlar" className="btn-ghost">Vazgeç</Link>}</div>
        </form>
      </details>

      <form className="flex gap-2">
        <div className="relative flex-1"><Search size={16} className="absolute left-3 top-3 text-muted" /><input name="q" defaultValue={sp.q} placeholder="Notlarda ara" className="input !pl-9" aria-label="Notlarda ara" /></div>
        <div className="w-40"><TopicSelect subjects={subjects} defaultValue={sp.topicId} allLabel="Tüm konular" id="filterTopic" /></div>
        <button className="btn-ghost">Filtrele</button>
      </form>
      <Link href={sp.onemli ? "/notlar" : "/notlar?onemli=1"} className={`chip ${sp.onemli ? "!bg-brand !text-brand-fg" : ""}`}>⭐ Sadece önemliler</Link>

      {!notes.length && <div className="card text-center text-sm text-muted">Not bulunamadı.</div>}
      <ul className="grid gap-2 sm:grid-cols-2">
        {notes.map((n) => (
          <li key={n.id} className={`card space-y-1.5 !p-3 ${n.important ? "!border-warn" : ""}`}>
            <div className="flex items-start gap-2">
              <p className="flex-1 font-semibold">{n.title}</p>
              <form action={toggleImportant.bind(null, n.id)}><button aria-label="Önemli" className={n.important ? "text-warn" : "text-muted"}><Star size={16} fill={n.important ? "currentColor" : "none"} /></button></form>
              <Link href={`/notlar?edit=${n.id}`} aria-label="Düzenle" className="text-muted"><Pencil size={16} /></Link>
              <form action={deleteNote.bind(null, n.id)}><button aria-label="Sil" className="text-muted hover:text-bad"><Trash2 size={16} /></button></form>
            </div>
            {n.topic && <span className="chip">{n.topic.name}</span>}
            <p className="line-clamp-4 whitespace-pre-line text-sm text-muted">
              {n.body.split(/(\*\*[^*]+\*\*)/).map((part, k) => part.startsWith("**") ? <mark key={k} className="rounded bg-warn/25 px-0.5 text-fg">{part.slice(2, -2)}</mark> : part)}
            </p>
            {n.images.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {n.images.map((f) => <a key={f} href={`/api/files/${f}`} target="_blank"><img src={`/api/files/${f}`} alt="Not görseli" loading="lazy" className="size-16 rounded-lg object-cover" /></a>)}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
