import Link from "next/link";
import { Trash2, Layers } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { db } from "@/lib/db";
import { getExamTopics } from "@/lib/exams";
import { TopicSelect } from "@/components/TopicSelect";
import { deleteCard, saveCard } from "@/app/actions/notes";
import { MASTER_STREAK } from "@/lib/srs";

export default async function Kartlar() {
  const { user, profile } = await requireProfile();
  const [subjects, cards, due] = await Promise.all([
    getExamTopics(profile.examId),
    db.flashcard.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100, include: { topic: { select: { name: true } } } }),
    db.flashcard.count({ where: { userId: user.id, nextReviewAt: { lte: new Date() } } }),
  ]);
  const learned = cards.filter((c) => c.streak >= MASTER_STREAK).length;
  return (
    <div className="space-y-4">
      <h1 className="h1">Flashcard</h1>
      <section className="flex items-center gap-3 rounded-3xl bg-gradient-to-r from-indigo-600 to-violet-600 p-4 text-white">
        <Layers size={32} />
        <div className="flex-1"><p className="font-semibold">{due} kart tekrar bekliyor</p><p className="text-xs text-indigo-100">{cards.length} kart · {learned} öğrenildi</p></div>
        {due > 0 ? <Link href="/kartlar/calis" className="btn bg-white text-indigo-700">Çalış</Link> : <span className="text-xs">Hepsi güncel ✓</span>}
      </section>
      <details className="card" open={!cards.length}>
        <summary className="cursor-pointer text-sm font-semibold">＋ Yeni kart</summary>
        <form action={saveCard} className="mt-3 space-y-2">
          <textarea name="front" required rows={2} placeholder="Ön yüz (soru / kavram)" className="input" aria-label="Ön yüz" />
          <textarea name="back" required rows={3} placeholder="Arka yüz (cevap / açıklama)" className="input" aria-label="Arka yüz" />
          <TopicSelect subjects={subjects} />
          <button className="btn-primary w-full">Kartı ekle</button>
        </form>
      </details>
      <ul className="space-y-2">
        {cards.map((c) => (
          <li key={c.id} className="card flex items-start gap-3 !p-3">
            <div className="min-w-0 flex-1"><p className="font-medium">{c.front}</p><p className="text-sm text-muted">{c.back}</p>
              <p className="mt-1 text-[11px] text-muted">{c.topic?.name && `${c.topic.name} · `}{c.streak >= MASTER_STREAK ? "✓ Öğrenildi" : `Sıradaki tekrar: ${c.nextReviewAt.toLocaleDateString("tr-TR")}`}</p></div>
            <form action={deleteCard.bind(null, c.id)}><button aria-label="Kartı sil" className="text-muted hover:text-bad"><Trash2 size={16} /></button></form>
          </li>
        ))}
      </ul>
    </div>
  );
}
