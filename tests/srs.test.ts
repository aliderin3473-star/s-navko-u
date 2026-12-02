import { describe, it, expect } from "vitest";
import { review, isAnswerCorrect, calcNet, MASTER_STREAK } from "../src/lib/srs";

const base = { easeFactor: 2.5, intervalDays: 0, streak: 0 };
describe("aralıklı tekrar", () => {
  it("tek doğru cevap soruyu öğrenilmiş saymaz", () => {
    const r = review(base, true);
    expect(r.mastered).toBe(false);
    expect(r.intervalDays).toBe(1);
  });
  it("aralık doğru cevaplarla büyür, art arda N doğruda öğrenilir", () => {
    let s = { ...base }; let r = review(s, true);
    const intervals: number[] = [];
    for (let i = 0; i < MASTER_STREAK; i++) { r = review(s, true); s = r; intervals.push(r.intervalDays); }
    expect(intervals[1]).toBeGreaterThan(intervals[0]);
    expect(r.mastered).toBe(true);
  });
  it("yanlış cevap seriyi ve aralığı sıfırlar, kolaylığı düşürür", () => {
    const r = review({ easeFactor: 2.5, intervalDays: 10, streak: 2 }, false);
    expect(r).toMatchObject({ streak: 0, intervalDays: 0, mastered: false });
    expect(r.easeFactor).toBeLessThan(2.5);
    expect(review({ easeFactor: 1.3, intervalDays: 0, streak: 0 }, false).easeFactor).toBe(1.3);
  });
});
describe("cevap kontrolü", () => {
  it("çoklu cevapta tüm doğrular seçilmeli, fazlası/eksiği yanlış", () => {
    expect(isAnswerCorrect(["a", "c"], ["c", "a"])).toBe(true);
    expect(isAnswerCorrect(["a"], ["a", "c"])).toBe(false);
    expect(isAnswerCorrect(["a", "b", "c"], ["a", "c"])).toBe(false);
    expect(isAnswerCorrect([], ["a"])).toBe(false);
  });
  it("net hesabı (4 yanlış 1 doğruyu götürür)", () => {
    expect(calcNet(30, 8, 0.25)).toBe(28);
    expect(calcNet(10, 3, 0.25)).toBe(9.25);
  });
});
import { levelFrom, xpFrom } from "../src/lib/xp";
describe("seviye/XP", () => {
  it("XP hesaplanır ve seviye eşikleri artar", () => {
    expect(xpFrom(10, 5, 10)).toBe(70);
    expect(levelFrom(0)).toEqual({ level: 1, into: 0, need: 200 });
    expect(levelFrom(200).level).toBe(2);
    expect(levelFrom(200 + 230).level).toBe(3);
  });
});
import { scoreBySubject } from "../src/lib/srs";
describe("deneme puanlama", () => {
  it("ders bazında doğru/yanlış/boş ve net hesaplanır", () => {
    const r = scoreBySubject([
      { subjectId: "m", name: "Mat", state: "C" }, { subjectId: "m", name: "Mat", state: "C" }, { subjectId: "m", name: "Mat", state: "W" },
      { subjectId: "t", name: "Tür", state: "B" }, { subjectId: "t", name: "Tür", state: "W" },
    ], 0.25);
    expect(r).toEqual([
      { subjectId: "m", name: "Mat", correct: 2, wrong: 1, blank: 0, net: 1.75 },
      { subjectId: "t", name: "Tür", correct: 0, wrong: 1, blank: 1, net: -0.25 },
    ]);
  });
});
