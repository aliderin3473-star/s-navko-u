// Bağlantı yokken verilen cevapları tarayıcıda biriktirir; bağlantı gelince OfflineSync bunları sunucuya gönderir.
// Doğru cevaplar istemciye hiç gönderilmediği için değerlendirme her zaman sunucuda yapılır.
export type PendingAnswer = { questionId: string; selected: string[]; spent: number; at: number; tries?: number };
const KEY = "sinav:pending-answers";
export const QUEUE_EVENT = "sinav:queue";

export function readQueue(): PendingAnswer[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
export function writeQueue(q: PendingAnswer[]) {
  try { localStorage.setItem(KEY, JSON.stringify(q)); } catch {}
  window.dispatchEvent(new Event(QUEUE_EVENT));
}
export function enqueue(a: PendingAnswer) {
  const q = readQueue().filter((x) => x.questionId !== a.questionId || x.at !== a.at);
  writeQueue([...q, a].slice(-500));
}
