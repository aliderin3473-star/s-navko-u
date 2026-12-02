import Link from "next/link";
import { Prisma } from "@prisma/client";
import { FileText, Video, Headphones, Link2, Star, Trash2, Download, Search } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { getExamTopics } from "@/lib/exams";
import { TopicSelect } from "@/components/TopicSelect";
import { ResourceForm } from "@/components/ResourceForm";
import { deleteResource, toggleFavorite } from "@/app/actions/library";

const KINDS = { PDF: ["PDF", FileText, "text-red-500"], VIDEO: ["Video", Video, "text-blue-500"], AUDIO: ["Ses", Headphones, "text-violet-500"], DOC: ["Doküman", FileText, "text-teal-500"], LINK: ["Bağlantı", Link2, "text-amber-500"] } as const;
const PAGE = 20;

export default async function Kutuphane({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { user, profile } = await requireProfile();
  const subjects = await getExamTopics(profile.examId);
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.ResourceWhereInput = {
    OR: [{ userId: user.id }, { userId: null }],
    ...(sp.kind && sp.kind in KINDS && { kind: sp.kind }),
    ...(sp.topicId && { topicId: sp.topicId }),
    ...(sp.fav && { favorites: { some: { userId: user.id } } }),
    ...(sp.q && { title: { contains: sp.q, mode: "insensitive" } }),
  };
  const [items, total] = await Promise.all([
    db.resource.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE,
      include: { topic: { select: { name: true } }, file: { select: { id: true, size: true } }, favorites: { where: { userId: user.id }, select: { userId: true } } } }),
    db.resource.count({ where }),
  ]);
  const qs = (o: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ kind: sp.kind, topicId: sp.topicId, fav: sp.fav, q: sp.q, ...o }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <div className="space-y-4">
      <h1 className="h1">Dijital Kütüphane</h1>
      <details className="card"><summary className="cursor-pointer text-sm font-semibold">＋ Kaynak ekle</summary>
        <ResourceForm><TopicSelect subjects={subjects} /></ResourceForm>
      </details>
      <form className="flex gap-2">
        {sp.kind && <input type="hidden" name="kind" value={sp.kind} />}
        <div className="relative flex-1"><Search size={16} className="absolute left-3 top-3 text-muted" /><input name="q" defaultValue={sp.q} placeholder="Kaynak ara" className="input !pl-9" aria-label="Kaynak ara" /></div>
        <div className="w-40"><TopicSelect subjects={subjects} defaultValue={sp.topicId} allLabel="Tüm konular" id="ft" /></div>
        <button className="btn-ghost">Ara</button>
      </form>
      <div className="flex flex-wrap gap-1.5 text-xs">
        <Link href={qs({ kind: undefined, page: undefined })} className={`chip ${!sp.kind ? "!bg-brand !text-brand-fg" : ""}`}>Tümü</Link>
        {Object.entries(KINDS).map(([k, [l]]) => <Link key={k} href={qs({ kind: k, page: undefined })} className={`chip ${sp.kind === k ? "!bg-brand !text-brand-fg" : ""}`}>{l}</Link>)}
        <Link href={qs({ fav: sp.fav ? undefined : "1", page: undefined })} className={`chip ${sp.fav ? "!bg-brand !text-brand-fg" : ""}`}>⭐ Favoriler</Link>
      </div>
      {!items.length && <div className="card text-center text-sm text-muted">Kaynak bulunamadı.</div>}
      <ul className="space-y-2">
        {items.map((r) => {
          const [label, Icon, color] = KINDS[r.kind as keyof typeof KINDS] ?? KINDS.LINK;
          const open = r.file ? `/api/files/${r.file.id}` : r.url!;
          const fav = r.favorites.length > 0;
          return (
            <li key={r.id} className="card space-y-2 !p-3">
              <div className="flex items-center gap-3">
                <Icon className={`shrink-0 ${color}`} size={24} />
                <a href={open} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1">
                  <p className="truncate font-medium">{r.title}</p>
                  <p className="text-xs text-muted">{label}{r.topic && ` · ${r.topic.name}`}{r.file && ` · ${(r.file.size / 1048576).toFixed(1)} MB`}{!r.userId && " · Platform"}</p>
                </a>
                <form action={toggleFavorite.bind(null, r.id)}><button aria-label={fav ? "Favoriden çıkar" : "Favorilere ekle"} className={fav ? "text-warn" : "text-muted"}><Star size={18} fill={fav ? "currentColor" : "none"} /></button></form>
                {r.file && <a href={`${open}?indir`} aria-label="İndir" className="text-muted"><Download size={18} /></a>}
                {r.userId && <form action={deleteResource.bind(null, r.id)}><button aria-label="Sil" className="text-muted hover:text-bad"><Trash2 size={18} /></button></form>}
              </div>
              {r.kind === "AUDIO" && r.file && <audio controls preload="none" src={open} className="w-full" />}
              {r.kind === "VIDEO" && r.file && <video controls preload="none" src={open} className="w-full rounded-xl" />}
            </li>
          );
        })}
      </ul>
      {total > PAGE && (
        <div className="flex justify-between">
          {page > 1 ? <Link className="btn-ghost" href={qs({ page: String(page - 1) })}>← Önceki</Link> : <span />}
          {page * PAGE < total && <Link className="btn-ghost" href={qs({ page: String(page + 1) })}>Sonraki →</Link>}
        </div>
      )}
    </div>
  );
}
