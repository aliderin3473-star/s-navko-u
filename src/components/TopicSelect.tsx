type S = { id: string; name: string; topics: { id: string; name: string }[] };
export function TopicSelect({ subjects, name = "topicId", defaultValue, allLabel = "Konu seç (opsiyonel)", id = "topicId" }: { subjects: S[]; name?: string; defaultValue?: string | null; allLabel?: string; id?: string }) {
  return (
    <select id={id} name={name} defaultValue={defaultValue ?? ""} className="input" aria-label="Konu">
      <option value="">{allLabel}</option>
      {subjects.map((s) => <optgroup key={s.id} label={s.name}>{s.topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>)}
    </select>
  );
}
