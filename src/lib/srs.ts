// SM-2 tabanlı aralıklı tekrar. Tek doğru cevap "öğrenildi" demek değildir:
// soru ancak art arda MASTER_STREAK kez doğru cevaplanınca öğrenildi sayılır.
export const MASTER_STREAK = 3;
export type SrsState = { easeFactor: number; intervalDays: number; streak: number };

export function review(s: SrsState, correct: boolean, now = new Date()) {
  let { easeFactor, intervalDays, streak } = s;
  if (correct) {
    streak += 1;
    intervalDays = streak === 1 ? 1 : streak === 2 ? 3 : Math.round(intervalDays * easeFactor);
    easeFactor = Math.min(2.8, easeFactor + 0.1);
  } else {
    streak = 0;
    intervalDays = 0; // aynı gün tekrar
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  }
  const nextReviewAt = new Date(now.getTime() + intervalDays * 86400000);
  return { easeFactor, intervalDays, streak, nextReviewAt, mastered: streak >= MASTER_STREAK };
}

export function isAnswerCorrect(selected: string[], correctIds: string[]) {
  if (selected.length !== correctIds.length) return false;
  const set = new Set(correctIds);
  return selected.every((id) => set.has(id));
}

export function calcNet(correct: number, wrong: number, penalty: number) {
  return Math.round((correct - wrong * penalty) * 100) / 100;
}

export type SubjectScore = { subjectId: string; name: string; correct: number; wrong: number; blank: number; net: number };
export function scoreBySubject(items: { subjectId: string; name: string; state: "C" | "W" | "B" }[], penalty: number): SubjectScore[] {
  const m = new Map<string, SubjectScore>();
  for (const it of items) {
    const s = m.get(it.subjectId) ?? { subjectId: it.subjectId, name: it.name, correct: 0, wrong: 0, blank: 0, net: 0 };
    if (it.state === "C") s.correct++; else if (it.state === "W") s.wrong++; else s.blank++;
    m.set(it.subjectId, s);
  }
  return [...m.values()].map((s) => ({ ...s, net: calcNet(s.correct, s.wrong, penalty) }));
}
