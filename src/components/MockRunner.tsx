"use client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Flag, ChevronLeft, ChevronRight, Grid3x3 } from "lucide-react";
import { submitMock } from "@/app/actions/mock";
import type { ClientQuestion } from "@/lib/questions";

type Saved = { answers: Record<string, string[]>; marked: string[]; startedAt: number };

export function MockRunner({ mockId, title, durationMin, questions }: { mockId: string; title: string; durationMin: number; questions: ClientQuestion[] }) {
  const key = `mock:${mockId}`;
  // Cevaplar tarayıcıda da saklanır: sayfa yenilenir veya bağlantı koparsa kaybolmaz.
  const [state, setState] = useState<Saved>(() => ({ answers: {}, marked: [], startedAt: Date.now() }));
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try { const s = localStorage.getItem(key); if (s) setState(JSON.parse(s)); } catch {}
    setLoaded(true);
  }, [key]);
  const [i, setI] = useState(0);
  const [showMap, setShowMap] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [pending, start] = useTransition();
  const submitted = useRef(false);

  useEffect(() => { if (loaded) try { localStorage.setItem(key, JSON.stringify(state)); } catch {} }, [key, state, loaded]);
  const left = Math.max(0, Math.round(durationMin * 60 - (now - state.startedAt) / 1000));

  const finish = useCallback(() => {
    if (submitted.current) return;
    submitted.current = true;
    start(async () => {
      try { localStorage.removeItem(key); } catch {}
      await submitMock(mockId, state.answers, (Date.now() - state.startedAt) / 1000);
    });
  }, [key, mockId, state]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { if (loaded && left === 0) finish(); }, [loaded, left, finish]);

  const q = questions[i];
  const sel = state.answers[q.id] ?? [];
  const multi = q.type === "MULTI";
  const answered = questions.filter((x) => state.answers[x.id]?.length).length;
  const isMarked = state.marked.includes(q.id);

  const pick = (id: string) => setState((s) => {
    const cur = s.answers[q.id] ?? [];
    const next = multi ? (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]) : cur[0] === id ? [] : [id];
    return { ...s, answers: { ...s.answers, [q.id]: next } };
  });
  const toggleMark = () => setState((s) => ({ ...s, marked: isMarked ? s.marked.filter((x) => x !== q.id) : [...s.marked, q.id] }));
  const confirmFinish = () => {
    const blank = questions.length - answered;
    if (confirm(blank ? `${blank} soru boş. Sınavı bitirmek istediğine emin misin?` : "Sınavı bitirmek istediğine emin misin?")) finish();
  };

  return (
    <div className="space-y-3">
      <div className="sticky top-0 z-20 -mx-4 flex items-center justify-between gap-2 border-b border-line bg-bg/95 px-4 py-2 backdrop-blur">
        <div className="min-w-0"><p className="truncate text-sm font-semibold">{title}</p><p className="text-xs text-muted">{answered}/{questions.length} cevaplandı</p></div>
        <span className={`rounded-lg px-2 py-1 font-mono text-sm font-bold ${left < 300 ? "bg-bad/10 text-bad" : "bg-soft"}`} role="timer" aria-label="Kalan süre" suppressHydrationWarning>
          {String(Math.floor(left / 3600)).padStart(2, "0")}:{String(Math.floor((left % 3600) / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}
        </span>
        <button onClick={confirmFinish} disabled={pending} className="btn-primary !px-3 !py-1.5 text-xs">{pending ? "Gönderiliyor…" : "Bitir"}</button>
      </div>

      {showMap && (
        <div className="card grid grid-cols-8 gap-1.5 sm:grid-cols-10" aria-label="Soru haritası">
          {questions.map((x, k) => {
            const a = state.answers[x.id]?.length, m = state.marked.includes(x.id);
            return (
              <button key={x.id} onClick={() => { setI(k); setShowMap(false); }}
                className={`relative aspect-square rounded-lg text-xs font-semibold ${k === i ? "ring-2 ring-brand" : ""} ${a ? "bg-brand text-brand-fg" : "bg-soft"}`}>
                {k + 1}{m && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-warn" />}
              </button>
            );
          })}
          <p className="col-span-full mt-1 text-[11px] text-muted">Mavi: cevaplandı · Turuncu nokta: işaretli</p>
        </div>
      )}

      <article className="card space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold">Soru {i + 1}</span>
          <span className="chip">{q.subject} · {q.topic}</span>
        </div>
        <p className="whitespace-pre-line text-[15px] leading-relaxed">{q.stem}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {q.imageUrl && <img src={q.imageUrl} alt="Soru görseli" loading="lazy" className="max-h-80 rounded-xl" />}
        {multi && <p className="text-xs text-muted">Birden fazla doğru cevap seçebilirsin.</p>}
        <ul className="space-y-2">
          {q.options.map((o) => (
            <li key={o.id}>
              <button onClick={() => pick(o.id)} aria-pressed={sel.includes(o.id)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left text-sm ${sel.includes(o.id) ? "border-brand bg-soft" : "border-line"}`}>
                <span className={`grid size-6 shrink-0 place-items-center rounded-full border text-xs font-bold ${sel.includes(o.id) ? "border-brand bg-brand text-brand-fg" : "border-current"}`}>{o.label}</span>
                <span>{o.text}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-muted">Seçili şıkka tekrar dokunarak cevabı silebilir, soruyu boş bırakabilirsin.</p>
      </article>

      <div className="flex items-center gap-2">
        <button onClick={() => setI(i - 1)} disabled={i === 0} className="btn-ghost !px-3" aria-label="Önceki soru"><ChevronLeft size={18} /></button>
        <button onClick={toggleMark} className={`btn-ghost flex-1 text-xs ${isMarked ? "!border-warn text-warn" : ""}`}><Flag size={14} /> {isMarked ? "İşaretli" : "Sonra dön"}</button>
        <button onClick={() => setShowMap((v) => !v)} className="btn-ghost flex-1 text-xs"><Grid3x3 size={14} /> Sorular</button>
        <button onClick={() => (i + 1 < questions.length ? setI(i + 1) : confirmFinish())} className="btn-primary !px-3" aria-label="Sonraki soru"><ChevronRight size={18} /></button>
      </div>
    </div>
  );
}
