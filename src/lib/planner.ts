// Kişisel çalışma programı üretici (saf fonksiyonlar — test edilebilir).
export type PlanTopic = {
  id: string; name: string; subjectId: string; subjectName: string;
  status: "NOT_STARTED" | "STUDYING" | "DONE" | "REVIEW";
  total: number; correct: number; weakSubject: boolean; strongSubject: boolean;
};
export type PlanTask = { date: Date; title: string; kind: "TOPIC" | "REVIEW" | "MOCK"; topicId: string | null; minutes: number };

const DAY = 86400000;
export const dayStart = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

// Öncelik: tekrar gereken > zayıf ders > düşük başarı > başlanmamış/çalışılıyor > tamamlanmış (aralıklı pekiştirme)
export function topicPriority(t: PlanTopic) {
  const rate = t.total ? t.correct / t.total : 0.5;
  let p = { REVIEW: 60, STUDYING: 45, NOT_STARTED: 40, DONE: 5 }[t.status];
  p += (1 - rate) * 40;
  if (t.weakSubject) p += 20;
  if (t.strongSubject) p -= 10;
  if (t.status === "DONE" && t.total >= 5 && rate >= 0.8) p -= 10;
  return p;
}

export function generatePlan(opts: {
  start: Date; days: number; dailyMinutes: number; topics: PlanTopic[]; dueReviews: number; examDate?: Date | null;
}): PlanTask[] {
  const tasks: PlanTask[] = [];
  const start = dayStart(opts.start);
  const block = 40;
  const ranked = [...opts.topics].sort((a, b) => topicPriority(b) - topicPriority(a));
  // Dersler arasında dönüşümlü dağıt (aynı gün tek derse yığılmasın)
  const bySubject = new Map<string, PlanTopic[]>();
  for (const t of ranked) bySubject.set(t.subjectId, [...(bySubject.get(t.subjectId) ?? []), t]);
  const queue: PlanTopic[] = [];
  while ([...bySubject.values()].some((l) => l.length)) for (const l of bySubject.values()) { const t = l.shift(); if (t) queue.push(t); }
  if (!queue.length) return tasks;
  let qi = 0;
  const examDay = opts.examDate ? dayStart(opts.examDate).getTime() : Infinity;

  for (let d = 0; d < opts.days; d++) {
    const date = new Date(start.getTime() + d * DAY);
    if (date.getTime() >= examDay) break;
    let left = Math.max(30, opts.dailyMinutes);
    if (opts.dueReviews > 0 || d % 2 === 1) {
      const m = Math.min(30, left);
      tasks.push({ date, title: "Yanlış defteri tekrarı", kind: "REVIEW", topicId: null, minutes: m });
      left -= m;
    }
    if (date.getDay() === 0 && left >= 60) { // pazar: haftalık deneme
      tasks.push({ date, title: "Haftalık deneme", kind: "MOCK", topicId: null, minutes: Math.min(left, 120) });
      left -= Math.min(left, 120);
    }
    const seen = new Set<string>();
    while (left >= 20 && seen.size < queue.length) {
      const t = queue[qi++ % queue.length];
      if (seen.has(t.id)) break;
      seen.add(t.id);
      const m = Math.min(block, left);
      const verb = t.status === "DONE" ? "Pekiştir" : t.status === "REVIEW" ? "Tekrar et" : t.status === "NOT_STARTED" ? "Öğren" : "Çalış";
      tasks.push({ date, title: `${t.subjectName}: ${t.name} — ${verb} + 10 soru`, kind: "TOPIC", topicId: t.id, minutes: m });
      left -= m;
    }
  }
  return tasks;
}

// Tamamlanmayan geçmiş görevleri sonraki günlere en az yüklü günden başlayarak dengeli aktarır.
export function redistribute<T extends { id: string; date: Date; minutes: number }>(
  overdue: T[], upcoming: { date: Date; minutes: number }[], today: Date, horizonDays = 7,
): { id: string; date: Date }[] {
  const load = new Map<number, number>();
  for (let i = 0; i < horizonDays; i++) load.set(dayStart(today).getTime() + i * DAY, 0);
  for (const u of upcoming) { const k = dayStart(u.date).getTime(); if (load.has(k)) load.set(k, load.get(k)! + u.minutes); }
  return overdue.map((t) => {
    const [k] = [...load.entries()].sort((a, b) => a[1] - b[1] || a[0] - b[0])[0];
    load.set(k, load.get(k)! + t.minutes);
    return { id: t.id, date: new Date(k) };
  });
}
