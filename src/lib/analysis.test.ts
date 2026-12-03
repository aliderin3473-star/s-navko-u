import { describe, expect, it } from "vitest";
import { analyze, levelOf } from "./analysis";

describe("eksik analizi", () => {
  it("seviye eşikleri", () => {
    expect(levelOf(2, 0)).toBe("AZ_VERI");
    expect(levelOf(10, 4)).toBe("KRITIK");
    expect(levelOf(10, 6)).toBe("GELISTIR");
    expect(levelOf(10, 7)).toBe("IYI");
  });
  it("eksikleri önceliğe göre sıralar, iyi ve hiç yanlış olmayanları dışarıda bırakır", () => {
    const r = analyze([
      { topicId: "a", name: "A", subjectId: "s", total: 10, correct: 9, activeWrong: 0 },
      { topicId: "b", name: "B", subjectId: "s", total: 4, correct: 1, activeWrong: 3 },
      { topicId: "c", name: "C", subjectId: "s", total: 20, correct: 8, activeWrong: 5 },
      { topicId: "d", name: "D", subjectId: "s", total: 1, correct: 0, activeWrong: 1 },
      { topicId: "e", name: "E", subjectId: "s", total: 2, correct: 2, activeWrong: 0 },
    ]);
    expect(r.weak.map((t) => t.topicId)).toEqual(["c", "b", "d"]);
  });
});
