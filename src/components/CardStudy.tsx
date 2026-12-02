"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { reviewCard } from "@/app/actions/notes";

export function CardStudy({ cards: initial }: { cards: { id: string; front: string; back: string }[] }) {
  const [cards] = useState(initial);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const [, start] = useTransition();
  if (i >= cards.length)
    return (
      <div className="card space-y-3 text-center">
        <p className="text-4xl">🎉</p><p className="h1">Tekrar tamamlandı</p>
        <p className="text-sm text-muted">{cards.length} karttan {known} tanesini bildin. Bilemediklerin bugün tekrar karşına çıkacak.</p>
        <Link href="/kartlar" className="btn-primary">Kartlara dön</Link>
      </div>
    );
  const c = cards[i];
  const answer = (k: boolean) => { start(() => reviewCard(c.id, k)); if (k) setKnown(known + 1); setFlipped(false); setI(i + 1); };
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Kart {i + 1}/{cards.length}</p>
      <button onClick={() => setFlipped(!flipped)} className="card grid min-h-64 w-full place-items-center p-6 text-center" aria-label="Kartı çevir">
        <div><p className="mb-2 text-xs uppercase tracking-wide text-muted">{flipped ? "Cevap" : "Soru"}</p><p className="whitespace-pre-line text-lg font-semibold">{flipped ? c.back : c.front}</p>
          {!flipped && <p className="mt-4 text-xs text-muted">Cevabı görmek için dokun</p>}</div>
      </button>
      {flipped && (
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => answer(false)} className="btn-ghost !border-bad text-bad">Tekrar etmeliyim</button>
          <button onClick={() => answer(true)} className="btn-primary !bg-ok">Öğrendim</button>
        </div>
      )}
    </div>
  );
}
