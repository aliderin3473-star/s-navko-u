// Toplu soru aktarımı: CSV ayrıştırma + doğrulama (saf fonksiyonlar, test edilebilir).
export const TEMPLATE_HEADERS = ["ders", "konu", "alt_konu", "tur", "zorluk", "soru", "A", "B", "C", "D", "E", "dogru", "aciklama", "kaynak", "koken", "telif", "gorsel_url"] as const;
export const TEMPLATE_EXAMPLE = ["Matematik", "Problemler", "", "TEK", "ORTA", "Bir işi Ali 6, Ayşe 12 günde bitiriyor. Birlikte kaç günde biter?", "3", "4", "5", "6", "9", "B",
  "1/6 + 1/12 = 1/4 → 4 gün.", "Özgün - Yayınevi X", "OZGUN", "Platform özgün", ""];

// RFC 4180 uyumlu: tırnaklı alanlar, kaçışlı tırnak (""), satır içi yeni satır, ; veya , ayraç, BOM.
export function parseCSV(text: string): string[][] {
  text = text.replace(/^﻿/, "");
  const first = text.split(/\r?\n/, 1)[0] ?? "";
  const delim = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim() !== ""));
}

const norm = (s: string) => s.trim().toLocaleLowerCase("tr-TR");
// Kodlar için Türkçe karakterleri ASCII'ye katla: "CIKMIS"/"ÇIKMIŞ"/"çıkmış" → "cikmis"
const code = (s: string) => norm(s).replace(/[ıi̇]/g, "i").replace(/ç/g, "c").replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o");
const TYPE: Record<string, "SINGLE" | "MULTI" | "TRUE_FALSE"> = { tek: "SINGLE", coklu: "MULTI", dy: "TRUE_FALSE", "dogru-yanlis": "TRUE_FALSE", single: "SINGLE", multi: "MULTI", true_false: "TRUE_FALSE" };
const DIFF: Record<string, "EASY" | "MEDIUM" | "HARD"> = { kolay: "EASY", orta: "MEDIUM", zor: "HARD", easy: "EASY", medium: "MEDIUM", hard: "HARD" };
const ORIGIN: Record<string, "PAST_EXAM" | "ORIGINAL"> = { cikmis: "PAST_EXAM", ozgun: "ORIGINAL", past_exam: "PAST_EXAM", original: "ORIGINAL" };

export type Catalog = { subjects: { id: string; name: string; topics: { id: string; name: string; subtopics: { id: string; name: string }[] }[] }[] };
export type ImportRow = {
  row: number; topicId: string; subtopicName: string | null; subtopicId: string | null; type: "SINGLE" | "MULTI" | "TRUE_FALSE"; difficulty: "EASY" | "MEDIUM" | "HARD";
  stem: string; options: { label: string; text: string; isCorrect: boolean }[]; explanation: string; source: string; origin: "PAST_EXAM" | "ORIGINAL"; license: string | null; imageUrl: string | null;
  subjectName: string; topicName: string;
};
export type ImportIssue = { row: number; message: string };

export function validateRows(table: string[][], catalog: Catalog, existingStems: Set<string> = new Set()) {
  const valid: ImportRow[] = [], errors: ImportIssue[] = [], warnings: ImportIssue[] = [];
  if (!table.length) return { valid, errors: [{ row: 0, message: "Dosya boş" }], warnings };
  const head = table[0].map((h) => norm(h));
  const missing = ["ders", "konu", "soru", "a", "b", "dogru", "aciklama", "kaynak"].filter((h) => !head.includes(h));
  if (missing.length) return { valid, errors: [{ row: 1, message: `Eksik sütun(lar): ${missing.join(", ")}. Şablonu kullanın.` }], warnings };
  const col = (r: string[], name: string) => (r[head.indexOf(name.toLowerCase())] ?? "").trim();
  const seen = new Set<string>();

  table.slice(1).forEach((r, i) => {
    const row = i + 2, errs: string[] = [];
    const subj = catalog.subjects.find((s) => norm(s.name) === norm(col(r, "ders")));
    const topic = subj?.topics.find((t) => norm(t.name) === norm(col(r, "konu")));
    if (!subj) errs.push(`Ders bulunamadı: "${col(r, "ders")}"`);
    else if (!topic) errs.push(`Konu bulunamadı: "${col(r, "konu")}" (${subj.name})`);
    const type = TYPE[code(col(r, "tur") || "tek")];
    if (!type) errs.push(`Geçersiz tür: "${col(r, "tur")}" (TEK, COKLU, DY)`);
    const difficulty = DIFF[code(col(r, "zorluk") || "orta")];
    if (!difficulty) errs.push(`Geçersiz zorluk: "${col(r, "zorluk")}" (KOLAY, ORTA, ZOR)`);
    const origin = ORIGIN[code(col(r, "koken") || "ozgun")];
    if (!origin) errs.push(`Geçersiz köken: "${col(r, "koken")}" (CIKMIS, OZGUN)`);
    const stem = col(r, "soru");
    if (stem.length < 5) errs.push("Soru metni çok kısa");
    let opts = ["A", "B", "C", "D", "E"].map((l) => ({ label: l, text: col(r, l) })).filter((o) => o.text);
    if (type === "TRUE_FALSE" && opts.length === 0) opts = [{ label: "A", text: "Doğru" }, { label: "B", text: "Yanlış" }];
    if (opts.length < 2) errs.push("En az 2 şık gerekli");
    const labels = opts.map((o) => o.label);
    if (labels.some((l, k) => l !== "ABCDE"[k])) errs.push("Şıklar arada boşluk olmadan A'dan başlayarak doldurulmalı");
    const correct = col(r, "dogru").toUpperCase().split(/[\s,;/]+/).filter(Boolean);
    if (!correct.length) errs.push("Doğru cevap boş");
    if (correct.some((c) => !labels.includes(c))) errs.push(`Doğru cevap şıklarda yok: "${col(r, "dogru")}"`);
    if (type !== "MULTI" && correct.length > 1) errs.push("Tek cevaplı soruda birden fazla doğru cevap var (çoklu ise tur=COKLU yazın)");
    const explanation = col(r, "aciklama"), source = col(r, "kaynak");
    if (!explanation) errs.push("Açıklama zorunlu");
    if (!source) errs.push("Kaynak zorunlu (telif takibi için)");
    const img = col(r, "gorsel_url");
    if (img && !/^https:\/\//.test(img)) errs.push("Görsel bağlantısı https ile başlamalı");
    if (origin === "PAST_EXAM" && !col(r, "telif")) warnings.push({ row, message: "Çıkmış soru için telif/izin bilgisi girilmemiş" });
    if (errs.length) return errors.push(...errs.map((message) => ({ row, message })));
    const key = `${topic!.id}|${norm(stem)}`;
    if (seen.has(key)) return warnings.push({ row, message: "Dosyada tekrar eden soru — atlandı" });
    if (existingStems.has(key)) return warnings.push({ row, message: "Bu soru sistemde zaten var — atlandı" });
    seen.add(key);
    const subName = col(r, "alt_konu") || null;
    const sub = subName ? topic!.subtopics.find((s) => norm(s.name) === norm(subName)) : undefined;
    if (subName && !sub) warnings.push({ row, message: `Yeni alt konu oluşturulacak: "${subName}"` });
    valid.push({ row, topicId: topic!.id, subtopicName: subName, subtopicId: sub?.id ?? null, type: type!, difficulty: difficulty!, stem,
      options: opts.map((o) => ({ ...o, isCorrect: correct.includes(o.label) })), explanation, source, origin: origin!,
      license: col(r, "telif") || null, imageUrl: img || null, subjectName: subj!.name, topicName: topic!.name });
  });
  return { valid, errors, warnings };
}
