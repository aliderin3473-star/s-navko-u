"use client";
import { useActionState, useState } from "react";
import { saveQuestion } from "@/app/actions/admin";

type S = { id: string; name: string; topics: { id: string; name: string; subtopics: { id: string; name: string }[] }[] };
type Q = { id: string; topicId: string; subtopicId: string | null; type: string; difficulty: string; stem: string; explanation: string; source: string; origin: string; license: string | null; imageUrl: string | null; options: { label: string; text: string; isCorrect: boolean }[] } | null;

export function QuestionForm({ subjects, q }: { subjects: S[]; q: Q }) {
  const [state, action, pending] = useActionState(saveQuestion, undefined);
  const [topicId, setTopicId] = useState(q?.topicId ?? "");
  const [type, setType] = useState(q?.type ?? "SINGLE");
  const subs = subjects.flatMap((s) => s.topics).find((t) => t.id === topicId)?.subtopics ?? [];
  const opt = (l: string) => q?.options.find((o) => o.label === l);
  const tf = type === "TRUE_FALSE" && !q;
  return (
    <form action={action} className="card space-y-3">
      {q && <input type="hidden" name="id" value={q.id} />}
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-xs text-muted">Konu<select name="topicId" required value={topicId} onChange={(e) => setTopicId(e.target.value)} className="input mt-1">
          <option value="">Seçin</option>{subjects.map((s) => <optgroup key={s.id} label={s.name}>{s.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>)}</select></label>
        <label className="text-xs text-muted">Alt konu<select name="subtopicId" defaultValue={q?.subtopicId ?? ""} key={topicId} className="input mt-1"><option value="">—</option>{subs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label className="text-xs text-muted">Tür<select name="type" value={type} onChange={(e) => setType(e.target.value)} className="input mt-1"><option value="SINGLE">Tek cevaplı</option><option value="MULTI">Çoklu cevaplı</option><option value="TRUE_FALSE">Doğru-Yanlış</option></select></label>
        <label className="text-xs text-muted">Zorluk<select name="difficulty" defaultValue={q?.difficulty ?? "MEDIUM"} className="input mt-1"><option value="EASY">Kolay</option><option value="MEDIUM">Orta</option><option value="HARD">Zor</option></select></label>
      </div>
      <label className="block text-xs text-muted">Soru metni<textarea name="stem" required rows={4} defaultValue={q?.stem} className="input mt-1" /></label>
      <label className="block text-xs text-muted">Görsel URL (https, opsiyonel)<input name="imageUrl" type="url" defaultValue={q?.imageUrl ?? ""} className="input mt-1" /></label>
      <fieldset className="space-y-1.5"><legend className="label">Şıklar (doğru olan(lar)ı işaretleyin)</legend>
        {["A", "B", "C", "D", "E"].map((l, i) => (
          <div key={l + type} className="flex items-center gap-2">
            <input type={type === "MULTI" ? "checkbox" : "radio"} name="correct" value={l} defaultChecked={opt(l)?.isCorrect} aria-label={`${l} doğru`} className="size-5" />
            <span className="w-4 font-bold">{l}</span>
            <input name={`opt_${l}`} defaultValue={opt(l)?.text ?? (tf ? ["Doğru", "Yanlış"][i] ?? "" : "")} className="input" aria-label={`${l} şıkkı`} />
          </div>
        ))}
      </fieldset>
      <label className="block text-xs text-muted">Açıklama / çözüm<textarea name="explanation" required rows={3} defaultValue={q?.explanation} className="input mt-1" /></label>
      <div className="grid gap-2 sm:grid-cols-3">
        <label className="text-xs text-muted">Kaynak<input name="source" required defaultValue={q?.source} className="input mt-1" /></label>
        <label className="text-xs text-muted">Köken<select name="origin" defaultValue={q?.origin ?? "ORIGINAL"} className="input mt-1"><option value="ORIGINAL">Özgün</option><option value="PAST_EXAM">Çıkmış soru</option><option value="AI_GENERATED">AI üretimi</option></select></label>
        <label className="text-xs text-muted">Telif / izin<input name="license" defaultValue={q?.license ?? ""} className="input mt-1" /></label>
      </div>
      {state?.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Kaydediliyor…" : "Kaydet"}</button>
    </form>
  );
}
