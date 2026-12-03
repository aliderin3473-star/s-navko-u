import { describe, expect, it } from "vitest";
import { calcScore, netOf, SCORE } from "./score";

describe("puan hesaplama", () => {
  it("net: 4 yanlış 1 doğruyu götürür, doğru+yanlış soru sayısını aşamaz", () => {
    const s = { key: "x", name: "x", q: 40 };
    expect(netOf(s, { d: 30, y: 8 }, 4)).toEqual({ d: 30, y: 8, b: 2, net: 28 });
    expect(netOf(s, { d: 38, y: 10 }, 4)).toMatchObject({ d: 38, y: 2, b: 0 });
    expect(netOf(s, { d: -3, y: 2.7 }, 4)).toMatchObject({ d: 0, y: 2, net: -0.5 });
  });
  it("tam net en yüksek puanı verir, puan sınırları aşılmaz", () => {
    for (const [code, cfg] of Object.entries(SCORE)) {
      const full = Object.fromEntries(cfg.sections.map((s) => [s.key, { d: s.q, y: 0 }]));
      for (const sc of calcScore(code, full).scores) { expect(sc.ham!).toBeGreaterThan(cfg.max * 0.98); expect(sc.ham!).toBeLessThanOrEqual(cfg.max); }
    }
  });
  it("YKS: OBP katkısı ve geçen yıl yerleşme kesintisi", () => {
    const e = { tr: { d: 30, y: 4 }, mat: { d: 20, y: 8 } };
    const a = calcScore("YKS", e, { diploma: 85 }), b = calcScore("YKS", e, { diploma: 85, placedLastYear: true });
    expect(a.obp).toBe(51); expect(b.obp).toBe(25.5);
    expect(a.scores[0].total! - a.scores[0].ham!).toBeCloseTo(51);
    expect(a.scores.find((s) => s.key === "SAY")!.valid).toBe(false); // AYT netı yokken SAY hesaplanmaz
  });
  it("YKS: TYT'de 0,5 net yoksa puan hesaplanmaz", () => {
    expect(calcScore("YKS", { tr: { d: 0, y: 4 } }).scores[0].ham).toBeNull();
  });
  it("HMGS baraj kontrolü", () => {
    expect(calcScore("HMGS", { hk: { d: 90, y: 8 } }).scores[0]).toMatchObject({ ham: 73.33, passed: true });
    expect(calcScore("HMGS", { hk: { d: 80, y: 12 } }).scores[0].passed).toBe(false);
  });
});

describe("YKS kılavuz yöntemi", () => {
  it("TYT puanı yalnızca Türkçe veya Temel Matematik'ten 0,5 ham puanla hesaplanır (Tablo 1D)", () => {
    expect(calcScore("YKS", { sos: { d: 15, y: 0 }, fen: { d: 15, y: 0 } }).scores[0].valid).toBe(false);
    expect(calcScore("YKS", { mat: { d: 1, y: 2 } }).scores[0].valid).toBe(true); // 1 - 0,5 = 0,5
  });
  it("puanlar 100-500 aralığında ve netle birlikte artar", () => {
    const a = calcScore("YKS", { tr: { d: 25, y: 5 }, mat: { d: 15, y: 5 } }).scores[0].ham!;
    const b = calcScore("YKS", { tr: { d: 30, y: 5 }, mat: { d: 15, y: 5 } }).scores[0].ham!;
    expect(a).toBeGreaterThan(100); expect(b).toBeGreaterThan(a); expect(b).toBeLessThan(500);
  });
  it("SAY için AYT Matematik veya Fen Bilimleri testinden 0,5 net gerekir; EA için Fen yetmez", () => {
    const e = { tr: { d: 30, y: 0 }, mat: { d: 20, y: 0 }, fiz: { d: 5, y: 0 } };
    const r = calcScore("YKS", e).scores;
    expect(r.find((s) => s.key === "SAY")!.valid).toBe(true);
    expect(r.find((s) => s.key === "EA")!.valid).toBe(false);
  });
});
