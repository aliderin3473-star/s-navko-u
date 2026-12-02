import { describe, it, expect } from "vitest";
import { parseCSV, validateRows, TEMPLATE_HEADERS, type Catalog } from "../src/lib/importer";

const cat: Catalog = { subjects: [{ id: "s1", name: "Matematik", topics: [{ id: "t1", name: "Problemler", subtopics: [{ id: "st1", name: "İşçi" }] }] }] };
const H = TEMPLATE_HEADERS.join(";");
const row = (o: Record<string, string>) => TEMPLATE_HEADERS.map((h) => o[h] ?? "").join(";");
const ok = { ders: "matematik", konu: "Problemler", tur: "TEK", zorluk: "ORTA", soru: "Bir soru metni?", A: "1", B: "2", C: "3", dogru: "b", aciklama: "çünkü", kaynak: "Özgün" };

describe("CSV ayrıştırma", () => {
  it("tırnak, kaçış, satır içi yeni satır, ; ayraç ve BOM", () => {
    const t = parseCSV('﻿a;b\n"x;y";"he said ""hi""\nline2"\r\n\n');
    expect(t).toEqual([["a", "b"], ["x;y", 'he said "hi"\nline2']]);
  });
  it("virgül ayraçlı dosya", () => { expect(parseCSV("a,b,c\n1,2,3")).toEqual([["a", "b", "c"], ["1", "2", "3"]]); });
});

describe("soru doğrulama", () => {
  it("geçerli satır (büyük/küçük harf duyarsız eşleşme)", () => {
    const r = validateRows(parseCSV(`${H}\n${row(ok)}`), cat);
    expect(r.errors).toEqual([]);
    expect(r.valid[0]).toMatchObject({ topicId: "t1", type: "SINGLE", difficulty: "MEDIUM", origin: "ORIGINAL" });
    expect(r.valid[0].options.filter((o) => o.isCorrect).map((o) => o.label)).toEqual(["B"]);
  });
  it("satır bazında anlaşılır hatalar", () => {
    const r = validateRows(parseCSV(`${H}\n${row({ ...ok, konu: "Yok" })}\n${row({ ...ok, dogru: "E" })}\n${row({ ...ok, dogru: "A,B" })}\n${row({ ...ok, kaynak: "" })}`), cat);
    expect(r.valid).toHaveLength(0);
    expect(r.errors.map((e) => e.row)).toEqual([2, 3, 4, 5]);
    expect(r.errors[0].message).toContain("Konu bulunamadı");
  });
  it("çoklu cevap, doğru-yanlış varsayılan şıkları, eksik sütun", () => {
    const r = validateRows(parseCSV(`${H}\n${row({ ...ok, tur: "COKLU", dogru: "A, C" })}\n${row({ ...ok, soru: "Dünya yuvarlaktır.", tur: "DY", A: "", B: "", C: "", dogru: "A" })}`), cat);
    expect(r.errors).toEqual([]);
    expect(r.valid[1].options.map((o) => o.text)).toEqual(["Doğru", "Yanlış"]);
    expect(validateRows([["ders", "soru"]], cat).errors[0].message).toContain("Eksik sütun");
  });
  it("Türkçe büyük/küçük harf ve karakterli kodlar (I/ı, Ç, Ş, Ü)", () => {
    const r = validateRows(parseCSV(`${H}\n${row({ ...ok, tur: "ÇOKLU", zorluk: "KOLAY", koken: "ÇIKMIŞ", telif: "ÖSYM izinli", dogru: "A,C" })}\n${row({ ...ok, soru: "İkinci soru", tur: "DOĞRU-YANLIŞ", zorluk: "zor", koken: "Özgün", A: "", B: "", C: "", dogru: "A" })}`), cat);
    expect(r.errors).toEqual([]);
    expect(r.valid.map((v) => [v.type, v.difficulty, v.origin])).toEqual([["MULTI", "EASY", "PAST_EXAM"], ["TRUE_FALSE", "HARD", "ORIGINAL"]]);
  });
  it("tekrarlar atlanır, yeni alt konu ve telif uyarısı verilir", () => {
    const r = validateRows(parseCSV(`${H}\n${row({ ...ok, alt_konu: "Havuz", koken: "CIKMIS" })}\n${row(ok)}\n${row({ ...ok, soru: "Mevcut soru metni" })}`), cat, new Set(["t1|mevcut soru metni"]));
    expect(r.valid).toHaveLength(1);
    expect(r.warnings.map((w) => w.message).join("|")).toMatch(/alt konu.*telif|telif.*alt konu/);
    expect(r.warnings.some((w) => w.message.includes("tekrar eden"))).toBe(true);
    expect(r.warnings.some((w) => w.message.includes("zaten var"))).toBe(true);
  });
});
