// Yanlış çözümlere göre eksik analizi (saf fonksiyon; DB sorgusundan bağımsız test edilir).
export type TopicRow = { topicId: string; name: string; subjectId: string; total: number; correct: number; activeWrong: number };
export type Level = "KRITIK" | "GELISTIR" | "IYI" | "AZ_VERI";

export const MIN_ATTEMPTS = 3;
export function levelOf(total: number, correct: number): Level {
  if (total < MIN_ATTEMPTS) return "AZ_VERI";
  const p = correct / total;
  return p < 0.5 ? "KRITIK" : p < 0.7 ? "GELISTIR" : "IYI";
}

// Öncelik puanı: başarısızlık oranı × güven (çözüm sayısı arttıkça) + defterde bekleyen yanlışlar
export function priority(t: TopicRow) {
  if (!t.total) return 0;
  const fail = 1 - t.correct / t.total;
  return fail * Math.min(1, t.total / 10) * 10 + t.activeWrong;
}

export function analyze(rows: TopicRow[]) {
  const topics = rows.map((t) => ({ ...t, level: levelOf(t.total, t.correct), score: priority(t) }));
  const weak = topics
    .filter((t) => t.level === "KRITIK" || t.level === "GELISTIR" || (t.level === "AZ_VERI" && t.total - t.correct > 0))
    .sort((a, b) => b.score - a.score);
  return { topics, weak };
}
