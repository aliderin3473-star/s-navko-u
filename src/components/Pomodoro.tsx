"use client";
import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, SkipForward, Settings } from "lucide-react";
import { logFocus } from "@/app/actions/focus";

type Cfg = { work: number; short: number; long: number; every: number };
type Phase = "work" | "short" | "long";
const DEF: Cfg = { work: 25, short: 5, long: 15, every: 4 };
const LABEL: Record<Phase, string> = { work: "Odaklan", short: "Kısa mola", long: "Uzun mola" };

function beep() {
  try { const c = new AudioContext(); const o = c.createOscillator(); o.frequency.value = 880; o.connect(c.destination); o.start(); o.stop(c.currentTime + 0.35); } catch {}
}

export function Pomodoro({ topics }: { topics: { id: string; name: string; subject: string }[] }) {
  const [cfg, setCfg] = useState<Cfg>(DEF);
  const [phase, setPhase] = useState<Phase>("work");
  const [left, setLeft] = useState(DEF.work * 60);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(0);
  const [topicId, setTopicId] = useState("");
  const [showCfg, setShowCfg] = useState(false);
  const endAt = useRef<number | null>(null);

  useEffect(() => { try { const s = localStorage.getItem("pomo"); if (s) { const c = { ...DEF, ...JSON.parse(s) }; setCfg(c); setLeft(c.work * 60); } } catch {} }, []);
  const dur = (p: Phase, c = cfg) => (p === "work" ? c.work : p === "short" ? c.short : c.long) * 60;

  const advance = async (completed: boolean) => {
    setRunning(false); endAt.current = null;
    if (phase === "work") {
      const spent = completed ? cfg.work : Math.floor((dur("work") - left) / 60);
      if (spent >= 1) await logFocus(spent, topicId || null);
      const n = completed ? done + 1 : done;
      setDone(n);
      const next: Phase = completed && n % cfg.every === 0 ? "long" : "short";
      setPhase(next); setLeft(dur(next));
    } else { setPhase("work"); setLeft(dur("work")); }
  };

  useEffect(() => {
    if (!running) return;
    endAt.current ??= Date.now() + left * 1000;
    const t = setInterval(() => {
      const l = Math.max(0, Math.round((endAt.current! - Date.now()) / 1000));
      setLeft(l);
      if (l === 0) {
        clearInterval(t); beep();
        if ("Notification" in window && Notification.permission === "granted") new Notification(phase === "work" ? "Süre doldu! Mola zamanı ☕" : "Mola bitti, odaklanma zamanı 🎯");
        advance(true);
      }
    }, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const toggle = () => {
    if (!running && "Notification" in window && Notification.permission === "default") Notification.requestPermission();
    if (running) { endAt.current = null; }
    setRunning(!running);
  };
  const saveCfg = (c: Cfg) => { setCfg(c); try { localStorage.setItem("pomo", JSON.stringify(c)); } catch {} if (!running) setLeft(dur(phase, c)); };
  const total = dur(phase), p = 1 - left / total, R = 110, C = 2 * Math.PI * R;

  return (
    <div className="card space-y-4 text-center">
      <div className="flex justify-center gap-1 text-xs">{(["work", "short", "long"] as Phase[]).map((k) => (
        <button key={k} disabled={running} onClick={() => { setPhase(k); setLeft(dur(k)); }} className={`rounded-full px-3 py-1 ${phase === k ? "bg-brand text-brand-fg" : "bg-soft"}`}>{LABEL[k]}</button>
      ))}</div>
      <div className="relative mx-auto size-60">
        <svg viewBox="0 0 240 240" className="size-full -rotate-90" aria-hidden>
          <circle cx="120" cy="120" r={R} fill="none" strokeWidth="12" className="stroke-soft" />
          <circle cx="120" cy="120" r={R} fill="none" strokeWidth="12" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - p)}
            className={phase === "work" ? "stroke-brand" : "stroke-ok"} style={{ transition: "stroke-dashoffset .3s linear" }} />
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <div><p className="font-mono text-5xl font-bold" role="timer" aria-label="Kalan süre">{String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}</p>
            <p className="text-sm text-muted">{LABEL[phase]} · {done} pomodoro</p></div>
        </div>
      </div>
      {phase === "work" && (
        <select value={topicId} onChange={(e) => setTopicId(e.target.value)} disabled={running} className="input mx-auto !w-auto" aria-label="Çalışılan konu">
          <option value="">Konu seç (opsiyonel)</option>{topics.map((t) => <option key={t.id} value={t.id}>{t.subject} · {t.name}</option>)}
        </select>
      )}
      <div className="flex justify-center gap-2">
        <button onClick={() => { setRunning(false); endAt.current = null; setLeft(dur(phase)); }} aria-label="Sıfırla" className="btn-ghost !px-3"><RotateCcw size={18} /></button>
        <button onClick={toggle} className="btn-primary !px-8 text-base">{running ? <><Pause size={18} /> Duraklat</> : <><Play size={18} /> Başlat</>}</button>
        <button onClick={() => advance(false)} aria-label="Fazı bitir" title={phase === "work" ? "Erken bitir (geçen süre kaydedilir)" : "Molayı atla"} className="btn-ghost !px-3"><SkipForward size={18} /></button>
        <button onClick={() => setShowCfg(!showCfg)} aria-label="Ayarlar" className="btn-ghost !px-3"><Settings size={18} /></button>
      </div>
      {showCfg && (
        <div className="grid grid-cols-4 gap-2 text-left">
          {([["work", "Çalışma"], ["short", "Kısa mola"], ["long", "Uzun mola"], ["every", "Uzun mola her"]] as const).map(([k, l]) => (
            <label key={k} className="text-xs text-muted">{l}<input type="number" min={1} max={k === "every" ? 10 : 120} value={cfg[k]} disabled={running}
              onChange={(e) => saveCfg({ ...cfg, [k]: Math.max(1, Number(e.target.value) || 1) })} className="input mt-1" /></label>
          ))}
        </div>
      )}
    </div>
  );
}
