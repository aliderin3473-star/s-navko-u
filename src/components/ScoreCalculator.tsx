"use client";
import { useEffect, useMemo, useState } from "react";
import { SCORE, calcScore, type Entry } from "@/lib/score";

const KEY = "sinav:puan-hesap";
const fmt = (n: number) => n.toLocaleString("tr-TR", { maximumFractionDigits: 2 });

export function ScoreCalculator({ defaultExam }: { defaultExam: string }) {
  const [exam, setExam] = useState(SCORE[defaultExam] ? defaultExam : "YKS");
  const [all, setAll] = useState<Record<string, Entry>>({});
  const [diploma, setDiploma] = useState("");
  const [placed, setPlaced] = useState(false);
  // Son girilenler yalnızca bu cihazda tutulur (sunucuya gönderilmez).
  useEffect(() => { try { const s = JSON.parse(localStorage.getItem(KEY) || "{}"); if (s.all) setAll(s.all); if (s.diploma) setDiploma(s.diploma); } catch {} }, []);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify({ all, diploma })); } catch {} }, [all, diploma]);

  const cfg = SCORE[exam], entry = all[exam] ?? {};
  const dip = diploma === "" ? undefined : Number(diploma.replace(",", "."));
  const res = useMemo(() => calcScore(exam, entry, { diploma: dip, placedLastYear: placed }), [exam, entry, dip, placed]);
  const set = (k: string, f: "d" | "y", v: string) => setAll((a) => ({ ...a, [exam]: { ...a[exam], [k]: { ...{ d: 0, y: 0 }, ...a[exam]?.[k], [f]: Number(v) || 0 } } }));
  const groups = [...new Set(cfg.sections.map((s) => s.group ?? ""))];

  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium" htmlFor="ps-exam">Sınav</label>
      <select id="ps-exam" className="input" value={exam} onChange={(e) => setExam(e.target.value)}>
        {Object.entries(SCORE).map(([k, c]) => <option key={k} value={k}>{c.name}</option>)}
      </select>

      {groups.map((g) => (
        <section key={g} className="card space-y-2">
          {g && <h2 className="font-semibold">{g}</h2>}
          <div className="grid grid-cols-[1fr_4rem_4rem_3.5rem] items-center gap-2 text-xs text-muted"><span>Test</span><span>Doğru</span><span>Yanlış</span><span className="text-right">Net</span></div>
          {res.rows.filter((r) => (r.group ?? "") === g).map((r) => (
            <div key={r.key} className="grid grid-cols-[1fr_4rem_4rem_3.5rem] items-center gap-2 text-sm">
              <span className="min-w-0"><span className="block truncate">{r.name}</span><span className="text-[11px] text-muted">{r.q} soru · {r.b} boş</span></span>
              <input aria-label={`${r.name} doğru`} inputMode="numeric" type="number" min={0} max={r.q} className="input !px-2 !py-1.5 text-center" value={entry[r.key]?.d || ""} placeholder="0" onChange={(e) => set(r.key, "d", e.target.value)} />
              <input aria-label={`${r.name} yanlış`} inputMode="numeric" type="number" min={0} max={r.q} className="input !px-2 !py-1.5 text-center" value={entry[r.key]?.y || ""} placeholder="0" onChange={(e) => set(r.key, "y", e.target.value)} />
              <b className="text-right tabular-nums" data-testid={`net-${r.key}`}>{fmt(r.net)}</b>
            </div>
          ))}
        </section>
      ))}

      {cfg.obp && (
        <section className="card space-y-2">
          <h2 className="font-semibold">Ortaöğretim başarı puanı (OBP)</h2>
          <label className="block text-sm" htmlFor="ps-dip">Diploma notu (50-100)</label>
          <input id="ps-dip" className="input" inputMode="decimal" placeholder="Örn. 85,40" value={diploma} onChange={(e) => setDiploma(e.target.value)} />
          {dip != null && !(dip >= 50 && dip <= 100) && <p className="text-xs text-bad" role="alert">Diploma notu 50 ile 100 arasında olmalı.</p>}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={placed} onChange={(e) => setPlaced(e.target.checked)} /> Geçen yıl bir programa yerleştim (OBP katkısı yarıya iner)</label>
        </section>
      )}

      <section className="card space-y-3" aria-live="polite">
        <div className="flex items-baseline justify-between"><h2 className="font-semibold">Sonuç</h2><span className="text-sm text-muted">Toplam net: <b className="text-fg" data-testid="total-net">{fmt(res.totalNet)}</b></span></div>
        <ul className="space-y-2">
          {res.scores.map((s) => (
            <li key={s.key} className="flex items-center justify-between rounded-xl bg-soft px-3 py-2.5" data-testid={`score-${s.key}`}>
              <span className="text-sm font-medium">{s.name}</span>
              {s.valid ? (
                <span className="text-right">
                  <b className="text-lg tabular-nums">{fmt(cfg.obp && res.obp ? s.total! : s.ham!)}</b>
                  {cfg.obp && res.obp > 0 && <span className="block text-[11px] text-muted">ham {fmt(s.ham!)} + OBP {fmt(res.obp)}</span>}
                  {s.passed != null && <span className={`block text-[11px] font-semibold ${s.passed ? "text-ok" : "text-bad"}`}>{s.passed ? "Barajı geçiyor" : `Baraj (${cfg.pass}) altında`}</span>}
                </span>
              ) : <span className="text-xs text-muted">Hesaplanmadı</span>}
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted">{cfg.note}</p>
        <p className="text-xs text-muted">⚠️ Sonuçlar tahminidir. ÖSYM puanları o yılın aday ortalamalarına göre standart puanla hesaplanır, gerçek puanın farklı olabilir.</p>
        <button type="button" className="btn-ghost w-full" onClick={() => setAll((a) => ({ ...a, [exam]: {} }))}>Temizle</button>
      </section>
    </div>
  );
}
