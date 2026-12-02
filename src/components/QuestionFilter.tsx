"use client";
import { useState } from "react";

type S = { id: string; name: string; topics: { id: string; name: string }[] };
export function QuestionFilter({ subjects }: { subjects: S[] }) {
  const [subjectId, setSubjectId] = useState("");
  const topics = subjects.find((s) => s.id === subjectId)?.topics ?? [];
  return (
    <form action="/coz" className="card space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="subjectId">Ders</label>
          <select id="subjectId" name="subjectId" className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">Tüm dersler</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select></div>
        <div><label className="label" htmlFor="topicId">Konu</label>
          <select id="topicId" name="topicId" className="input" disabled={!topics.length} key={subjectId}>
            <option value="">Tüm konular</option>{topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select></div>
        <div><label className="label" htmlFor="difficulty">Zorluk</label>
          <select id="difficulty" name="difficulty" className="input"><option value="">Karışık</option><option value="EASY">Kolay</option><option value="MEDIUM">Orta</option><option value="HARD">Zor</option></select></div>
        <div><label className="label" htmlFor="count">Soru sayısı</label>
          <input id="count" name="count" type="number" min={1} max={100} defaultValue={10} className="input" /></div>
        <div><label className="label" htmlFor="mode">Kapsam</label>
          <select id="mode" name="mode" className="input">
            <option value="random">Rastgele</option><option value="unsolved">Çözmediklerim</option><option value="solved">Daha önce çözdüklerim</option>
            <option value="wrong">Sadece yanlışlarım</option><option value="favorite">Favorilerim</option><option value="later">Sonra çözeceklerim</option>
          </select></div>
        <div><label className="label" htmlFor="timer">Süre (dk, opsiyonel)</label>
          <input id="timer" name="timer" type="number" min={0} max={300} placeholder="Süresiz" className="input" /></div>
      </div>
      <button className="btn-primary w-full">Teste başla</button>
    </form>
  );
}
