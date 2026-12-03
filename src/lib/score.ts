// Tahmini puan hesaplama. Net hesabı kesindir (4 yanlış 1 doğruyu götürür).
// Puan katsayıları ÖSYM'nin yıllara göre değişen standart puan hesabının yaklaşık karşılığıdır;
// sonuç her zaman "tahmini" olarak gösterilir. Katsayılar tek yerde tutulur, yıllık güncellenebilir.
export type Section = { key: string; name: string; q: number; group?: string };
export type ScoreType = { key: string; name: string; base: number; coef: Record<string, number>; requires?: string[] };
export type ScoreConfig = { name: string; sections: Section[]; penalty: number; max: number; types: ScoreType[]; obp?: boolean; pass?: number; note: string };

const TYT40 = { tr: 1.32, sos: 1.36, mat: 1.32, fen: 1.36 }; // TYT'nin yerleştirme puanına %40 katkısı
export const SCORE: Record<string, ScoreConfig> = {
  YKS: {
    name: "YKS (TYT-AYT)", penalty: 4, max: 500, obp: true,
    sections: [
      { key: "tr", name: "Türkçe", q: 40, group: "TYT" }, { key: "sos", name: "Sosyal Bilimler", q: 20, group: "TYT" },
      { key: "mat", name: "Temel Matematik", q: 40, group: "TYT" }, { key: "fen", name: "Fen Bilimleri", q: 20, group: "TYT" },
      { key: "amat", name: "Matematik", q: 40, group: "AYT" }, { key: "fiz", name: "Fizik", q: 14, group: "AYT" },
      { key: "kim", name: "Kimya", q: 13, group: "AYT" }, { key: "bio", name: "Biyoloji", q: 13, group: "AYT" },
      { key: "edb", name: "Türk Dili ve Edebiyatı", q: 24, group: "AYT" }, { key: "tar1", name: "Tarih-1", q: 10, group: "AYT" },
      { key: "cog1", name: "Coğrafya-1", q: 6, group: "AYT" }, { key: "tar2", name: "Tarih-2", q: 11, group: "AYT" },
      { key: "cog2", name: "Coğrafya-2", q: 11, group: "AYT" }, { key: "fel", name: "Felsefe Grubu", q: 12, group: "AYT" },
      { key: "din", name: "Din Kültürü", q: 6, group: "AYT" },
    ],
    types: [
      { key: "TYT", name: "TYT", base: 100, coef: { tr: 3.3, sos: 3.4, mat: 3.3, fen: 3.4 } },
      { key: "SAY", name: "Sayısal", base: 100, coef: { ...TYT40, amat: 3.0, fiz: 2.85, kim: 3.07, bio: 3.07 }, requires: ["amat", "fiz", "kim", "bio"] },
      { key: "EA", name: "Eşit Ağırlık", base: 100, coef: { ...TYT40, amat: 3.0, edb: 3.0, tar1: 2.8, cog1: 3.33 }, requires: ["amat", "edb", "tar1", "cog1"] },
      { key: "SOZ", name: "Sözel", base: 100, coef: { ...TYT40, edb: 3.0, tar1: 2.8, cog1: 3.33, tar2: 2.91, cog2: 2.91, fel: 3.0, din: 3.33 }, requires: ["edb", "tar1", "cog1", "tar2", "cog2", "fel", "din"] },
    ],
    note: "TYT puanı için en az bir TYT testinde 0,5 net gerekir. OBP katkısı: diploma notu × 5 × 0,12 (geçen yıl bir programa yerleştiysen 0,06).",
  },
  KPSS: {
    name: "KPSS (Lisans GY-GK)", penalty: 4, max: 100,
    sections: [
      { key: "tr", name: "Türkçe", q: 30, group: "Genel Yetenek" }, { key: "mat", name: "Matematik", q: 30, group: "Genel Yetenek" },
      { key: "tar", name: "Tarih", q: 27, group: "Genel Kültür" }, { key: "cog", name: "Coğrafya", q: 18, group: "Genel Kültür" },
      { key: "vat", name: "Vatandaşlık", q: 9, group: "Genel Kültür" }, { key: "gun", name: "Güncel Bilgiler", q: 6, group: "Genel Kültür" },
    ],
    types: [{ key: "P3", name: "KPSS P3", base: 40, coef: { tr: 0.5, mat: 0.5, tar: 0.5, cog: 0.5, vat: 0.5, gun: 0.5 } }],
    note: "P3 puanında Genel Yetenek ve Genel Kültür eşit ağırlıktadır.",
  },
  ALES: {
    name: "ALES", penalty: 4, max: 100, pass: 55,
    sections: [{ key: "say", name: "Sayısal", q: 50 }, { key: "soz", name: "Sözel", q: 50 }],
    types: [
      { key: "SAY", name: "ALES Sayısal", base: 30, coef: { say: 1.05, soz: 0.35 } },
      { key: "EA", name: "ALES Eşit Ağırlık", base: 30, coef: { say: 0.7, soz: 0.7 } },
      { key: "SOZ", name: "ALES Sözel", base: 30, coef: { say: 0.35, soz: 1.05 } },
    ],
    note: "Sayısal puanda sayısal test %75, Sözel puanda sözel test %75 ağırlıktadır. Lisansüstü başvurularda genellikle en az 55 istenir.",
  },
  DGS: {
    name: "DGS", penalty: 4, max: 500,
    sections: [{ key: "say", name: "Sayısal", q: 60 }, { key: "soz", name: "Sözel", q: 60 }],
    types: [
      { key: "SAY", name: "DGS Sayısal", base: 100, coef: { say: 5, soz: 1.667 } },
      { key: "EA", name: "DGS Eşit Ağırlık", base: 100, coef: { say: 3.333, soz: 3.333 } },
      { key: "SOZ", name: "DGS Sözel", base: 100, coef: { say: 1.667, soz: 5 } },
    ],
    note: "Ön lisans başarı puanı (ÖBP) katkısı bu hesaba dahil değildir.",
  },
  HMGS: {
    name: "HMGS", penalty: 4, max: 100, pass: 70,
    sections: [{ key: "hk", name: "Hukuk ve hukuk dışı sorular", q: 120 }],
    types: [{ key: "HMGS", name: "HMGS puanı", base: 0, coef: { hk: 100 / 120 } }],
    note: "Puan, netin 120 soru üzerinden 100'lük sisteme çevrilmesiyle tahmin edilir. Başarı için 70 puan gerekir.",
  },
  HAKIMLIK: {
    name: "Hakimlik-Savcılık (yazılı)", penalty: 4, max: 100, pass: 70,
    sections: [{ key: "alan", name: "Alan bilgisi", q: 80 }, { key: "genel", name: "Genel kültür ve genel yetenek", q: 20 }],
    types: [{ key: "HAK", name: "Yazılı sınav puanı", base: 0, coef: { alan: 1, genel: 1 } }],
    note: "100 soru, 100 puan üzerinden tahmin edilir; mülakata çağrılmak için en az 70 puan gerekir. Güncel kılavuzdaki soru dağılımını kontrol et.",
  },
};

export type Entry = Record<string, { d: number; y: number }>;
const clampInt = (v: unknown, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.floor(Number(v) || 0)));

export function netOf(sec: Section, e: { d: number; y: number } | undefined, penalty: number) {
  const d = clampInt(e?.d, 0, sec.q), y = clampInt(e?.y, 0, sec.q - d);
  return { d, y, b: sec.q - d - y, net: Math.round((d - (penalty ? y / penalty : 0)) * 100) / 100 };
}

export function calcScore(code: string, entry: Entry, opt: { diploma?: number; placedLastYear?: boolean } = {}) {
  const cfg = SCORE[code]; if (!cfg) throw new Error("Bilinmeyen sınav: " + code);
  const nets: Record<string, number> = {}; const rows = cfg.sections.map((s) => { const r = netOf(s, entry[s.key], cfg.penalty); nets[s.key] = r.net; return { ...s, ...r }; });
  const dip = opt.diploma != null && opt.diploma >= 50 && opt.diploma <= 100 ? opt.diploma : null;
  const obp = cfg.obp && dip != null ? Math.round(dip * 5 * (opt.placedLastYear ? 0.06 : 0.12) * 100) / 100 : 0;
  const tytOk = code !== "YKS" || ["tr", "sos", "mat", "fen"].some((k) => nets[k] >= 0.5);
  const scores = cfg.types.map((t) => {
    const raw = t.base + Object.entries(t.coef).reduce((a, [k, c]) => a + c * Math.max(0, nets[k] ?? 0), 0);
    const ham = Math.round(Math.min(cfg.max, Math.max(0, raw)) * 100) / 100;
    const valid = tytOk && (!t.requires || t.requires.some((k) => (nets[k] ?? 0) > 0));
    return { key: t.key, name: t.name, valid, ham: valid ? ham : null, total: valid ? Math.round((ham + obp) * 100) / 100 : null,
      passed: cfg.pass != null && valid ? ham >= cfg.pass : null };
  });
  const totalNet = Math.round(rows.reduce((a, r) => a + r.net, 0) * 100) / 100;
  return { rows, totalNet, obp, scores };
}
