"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import type { WrongReason } from "@prisma/client";
import { answerQuestion, reportQuestion, setWrongReason, toggleBookmark } from "@/app/actions/study";
import type { ClientQuestion } from "@/lib/questions";

import { DIFF, ORIGIN, REASONS } from "@/lib/labels";
import { enqueue } from "@/lib/offline-queue";

type Result = { isCorrect: boolean; correctIds: string[]; explanation: string; pending?: boolean };

export function Solver({ questions: initial, bookmarks, timerMin }: {
  questions: ClientQuestion[]; bookmarks: { questionId: string; kind: string }[]; timerMin: number;
}) {
  // Soru seti ilk yüklemede sabitlenir; sunucu yeniden render etse bile test değişmez.
  const [questions] = useState(initial);
  const [i, setI] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [results, setResults] = useState<Record<string, Result>>({});
  const [marks, setMarks] = useState(() => new Set(bookmarks.map((b) => `${b.questionId}:${b.kind}`)));
  const [reason, setReason] = useState<Record<string, WrongReason>>({});
  const [finished, setFinished] = useState(false);
  const [quota, setQuota] = useState<number | null>(null);
  const [left, setLeft] = useState(timerMin * 60);
  const [pending, start] = useTransition();
  const startedAt = useRef(Date.now());

  const q = questions[i];
  const res = results[q?.id];
  const multi = q?.type === "MULTI";

  useEffect(() => {
    if (!timerMin || finished) return;
    const t = setInterval(() => setLeft((s) => { if (s <= 1) { setFinished(true); return 0; } return s - 1; }), 1000);
    return () => clearInterval(t);
  }, [timerMin, finished]);

  function pick(id: string) {
    if (res) return;
    setSelected((s) => (multi ? (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]) : [id]));
  }
  function submit() {
    const spent = (Date.now() - startedAt.current) / 1000;
    // Bağlantı yoksa (veya istek ağ hatasıyla düşerse) cevap kuyruğa alınır, bağlantı gelince gönderilir.
    const queue = () => {
      enqueue({ questionId: q.id, selected, spent, at: Date.now() });
      setResults((m) => ({ ...m, [q.id]: { isCorrect: false, correctIds: [], explanation: "", pending: true } }));
    };
    if (typeof navigator !== "undefined" && !navigator.onLine) return queue();
    start(async () => {
      try {
        const r = await answerQuestion(q.id, selected, spent);
        if ("quotaExceeded" in r) { setQuota(r.limit ?? 0); return; }
        setResults((m) => ({ ...m, [q.id]: r }));
      } catch {
        if (!navigator.onLine) queue(); else alert("Cevap kaydedilemedi. Lütfen tekrar dene.");
      }
    });
  }
  function next() {
    if (i + 1 >= questions.length) return setFinished(true);
    setI(i + 1); setSelected([]); startedAt.current = Date.now();
  }
  function mark(kind: "FAVORITE" | "LATER") {
    const k = `${q.id}:${kind}`;
    start(async () => {
      const on = await toggleBookmark(q.id, kind);
      setMarks((m) => { const n = new Set(m); if (on) n.add(k); else n.delete(k); return n; });
    });
  }
  function report() {
    const msg = prompt("Bu soruda ne hatalı? (kısaca açıklayın)");
    if (msg && msg.trim().length >= 3) start(async () => { await reportQuestion(q.id, msg); alert("Teşekkürler, bildiriminiz alındı."); });
  }

  if (quota !== null)
    return (
      <div className="card space-y-3 text-center">
        <p className="text-4xl">⏳</p><h1 className="h1">Günlük ücretsiz kotan doldu</h1>
        <p className="text-sm text-muted">Ücretsiz planda günde {quota} soru çözebilirsin. Yarın kaldığın yerden devam edebilir ya da Premium ile sınırsız çözebilirsin.</p>
        <div className="flex gap-2"><Link href="/panel" className="btn-ghost flex-1">Ana sayfa</Link><Link href="/abonelik" className="btn-primary flex-1">Premium</Link></div>
      </div>
    );
  if (finished) {
    const all = Object.values(results);
    const queued = all.filter((r) => r.pending).length;
    const vals = all.filter((r) => !r.pending);
    const correct = vals.filter((r) => r.isCorrect).length;
    return (
      <div className="card space-y-4 text-center">
        <p className="text-4xl">{correct / Math.max(vals.length, 1) >= 0.7 ? "🎉" : "💪"}</p>
        <h1 className="h1">Test tamamlandı</h1>
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-soft p-3"><div className="text-2xl font-bold text-ok">{correct}</div><div className="text-xs text-muted">Doğru</div></div>
          <div className="rounded-xl bg-soft p-3"><div className="text-2xl font-bold text-bad">{vals.length - correct}</div><div className="text-xs text-muted">Yanlış</div></div>
          <div className="rounded-xl bg-soft p-3"><div className="text-2xl font-bold">{questions.length - all.length}</div><div className="text-xs text-muted">Boş</div></div>
        </div>
        {queued > 0 && <p className="rounded-xl bg-warn/10 p-2 text-sm">{queued} cevap çevrimdışı verildi; bağlantı gelince değerlendirilip istatistiklerine eklenecek.</p>}
        {vals.length - correct > 0 && <p className="text-sm text-muted">Yanlışların otomatik olarak yanlış defterine eklendi ve tekrar takvimine alındı.</p>}
        <div className="flex gap-2">
          <Link href="/yanlislar" className="btn-ghost flex-1">Yanlış defteri</Link>
          <Link href="/sorular" className="btn-primary flex-1">Yeni test</Link>
        </div>
      </div>
    );
  }

  const optClass = (id: string) => {
    if (!res) return selected.includes(id) ? "border-brand bg-soft" : "border-line hover:border-brand/50";
    if (res.pending) return selected.includes(id) ? "border-brand bg-soft" : "border-line opacity-70";
    if (res.correctIds.includes(id)) return "border-ok bg-ok/10";
    if (selected.includes(id)) return "border-bad bg-bad/10";
    return "border-line opacity-70";
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold">Soru {i + 1}/{questions.length}</span>
        {timerMin > 0 && <span className={`font-mono ${left < 60 ? "text-bad" : "text-muted"}`}>⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>}
        <button className="text-xs text-muted underline" onClick={() => setFinished(true)}>Bitir</button>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-soft"><div className="h-full bg-brand transition-all" style={{ width: `${((i + (res ? 1 : 0)) / questions.length) * 100}%` }} /></div>

      <article className="card space-y-4">
        <div className="flex flex-wrap gap-1.5">
          <span className="chip">{q.subject}</span><span className="chip">{q.topic}</span><span className="chip">{DIFF[q.difficulty]}</span>
          <span className="chip">{ORIGIN[q.origin]}</span>
        </div>
        <p className="whitespace-pre-line text-[15px] leading-relaxed">{q.stem}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {q.imageUrl && <img src={q.imageUrl} alt="Soru görseli" loading="lazy" className="max-h-80 rounded-xl" />}
        {multi && !res && <p className="text-xs text-muted">Birden fazla doğru cevap seçebilirsin.</p>}
        <ul className="space-y-2">
          {q.options.map((o) => (
            <li key={o.id}>
              <button disabled={!!res} onClick={() => pick(o.id)} className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left text-sm transition ${optClass(o.id)}`}>
                <span className="grid size-6 shrink-0 place-items-center rounded-full border border-current text-xs font-bold">{o.label}</span>
                <span>{o.text}</span>
              </button>
            </li>
          ))}
        </ul>

        {res?.pending && (
          <div className="rounded-xl bg-warn/10 p-3 text-sm">
            <p className="font-semibold">📶 Çevrimdışı kaydedildi</p>
            <p className="text-muted">Cevabın bu cihazda saklandı. Bağlantı gelince değerlendirilecek; açıklama ve doğru cevap o zaman yanlış defterinde görünür.</p>
          </div>
        )}
        {res && !res.pending && (
          <div className={`space-y-2 rounded-xl p-3 text-sm ${res.isCorrect ? "bg-ok/10" : "bg-bad/10"}`}>
            <p className="font-semibold">{res.isCorrect ? "✅ Doğru!" : "❌ Yanlış"}</p>
            <p className="whitespace-pre-line leading-relaxed">{res.explanation}</p>
            <p className="text-xs text-muted">Kaynak: {q.source}</p>
            {!res.isCorrect && (
              <div>
                <p className="label !mt-2">Neden yanlış yaptın?</p>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(REASONS) as WrongReason[]).map((r) => (
                    <button key={r} onClick={() => { setReason((m) => ({ ...m, [q.id]: r })); start(() => setWrongReason(q.id, r)); }}
                      className={`rounded-full border px-2.5 py-1 text-xs ${reason[q.id] === r ? "border-brand bg-soft text-brand" : "border-line"}`}>{REASONS[r]}</button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </article>

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => mark("FAVORITE")} className="btn-ghost !px-3 text-xs" aria-pressed={marks.has(`${q.id}:FAVORITE`)}>{marks.has(`${q.id}:FAVORITE`) ? "⭐ Favoride" : "☆ Favori"}</button>
        <button onClick={() => mark("LATER")} className="btn-ghost !px-3 text-xs" aria-pressed={marks.has(`${q.id}:LATER`)}>{marks.has(`${q.id}:LATER`) ? "🕒 Kayıtlı" : "🕒 Sonra çöz"}</button>
        <button onClick={report} className="btn-ghost !px-3 text-xs">⚠ Raporla</button>
        <div className="ml-auto flex gap-2">
          {!res && <button onClick={next} className="btn-ghost">Boş geç</button>}
          {res ? <button onClick={next} className="btn-primary">{i + 1 >= questions.length ? "Sonuçlar" : "Sonraki →"}</button>
            : <button onClick={submit} disabled={!selected.length || pending} className="btn-primary">{pending ? "…" : "Cevapla"}</button>}
        </div>
      </div>
    </div>
  );
}
