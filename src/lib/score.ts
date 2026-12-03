// Tahmini puan hesaplama. Net hesabı kesindir (4 yanlış 1 doğruyu götürür).
// Puan katsayıları ÖSYM'nin yıllara göre değişen standart puan hesabının yaklaşık karşılığıdır;
// sonuç her zaman "tahmini" olarak gösterilir. Katsayılar tek yerde tutulur, yıllık güncellenebilir.
export type Section = { key: string; name: string; q: number; group?: string };
export type ScoreType = { key: string; name: string; base: number; coef: Record<string, number>; requires?: string[] };
export type ScoreConfig = { name: string; sections: Section[]; penalty: number; max: number; types: ScoreType[]; obp?: boolean; pass?: number; note: string; method?: "standart" };

// ---- YKS: 2025-YKS Kılavuzu 3.10.1, Tablo 1C/1D/1E ve 4.1-4.2'ye göre ----
// Ham puan = D - Y/4 → her test için standart puan SP = 50 + 10·(ham - ort)/ss
// → ağırlıklı puan (A-TYT, A-SAY, A-EA, A-SÖZ) → 100-500 aralığına dönüştürme → + 0,12·OBP
// ÖNEMLİ: Kılavuz ortalama ve standart sapmayı son sınıf adaylarından alır; bu değerler sınavdan sonra
// ÖSYM "Sayısal Bilgiler" belgesinde yayımlanır. Aşağıdakiler 2025-YKS TÜM ADAYLAR değerleridir ve
// haber kaynaklarından alınmıştır (ÖSYM belgesiyle doğrulanmalı). Yeni yıl verisi gelince yalnızca burayı güncelleyin.
export const YKS_PARAMS = {
  year: 2025, source: "2025-YKS test ortalamaları ve standart sapmaları (tüm adaylar; haber kaynakları, ÖSYM belgesiyle doğrulanmalı)",
  stats: {
    tr: [21.243, 7.848], sos: [9.496, 4.042], mat: [6.006, 7.067], fen: [4.122, 4.862],
    edb: [6.63, 5.452], tar1: [2.243, 2.423], cog1: [2.646, 1.856], tar2: [1.426, 1.965], cog2: [2.035, 2.8],
    fel: [2.365, 2.386], din: [1.473, 1.796], amat: [6.79, 8.12], fiz: [2.732, 3.384], kim: [1.758, 3.229], bio: [2.556, 2.327],
  } as Record<string, [number, number]>,
};
// Tablo 1C (TYT) ve Tablo 1E (SAY/EA/SÖZ) ağırlıkları, %
const W_TYT: Record<string, number> = { tr: 33, sos: 17, mat: 33, fen: 17 };
const W_AYT: Record<string, Record<string, number>> = {
  SAY: { amat: 30, fiz: 10, kim: 10, bio: 10 },
  EA: { amat: 30, edb: 18, tar1: 7, cog1: 5 },
  SOZ: { edb: 18, tar1: 7, cog1: 5, tar2: 8, cog2: 8, fel: 9, din: 5 },
};
// Tablo 1D: ağırlıklı puan için ilgili testlerin en az birinden ≥ 0,5 ham puan (AYT testleri bütün olarak)
const sum = (h: Record<string, number>, ks: string[]) => ks.reduce((a, k) => a + (h[k] ?? 0), 0);
const AYT_FEN = ["fiz", "kim", "bio"], AYT_TDE = ["edb", "tar1", "cog1"], AYT_SB2 = ["tar2", "cog2", "fel", "din"];
const RULE: Record<string, (h: Record<string, number>) => boolean> = {
  TYT: (h) => (h.tr ?? 0) >= 0.5 || (h.mat ?? 0) >= 0.5,
  SAY: (h) => (h.amat ?? 0) >= 0.5 || sum(h, AYT_FEN) >= 0.5,
  EA: (h) => (h.amat ?? 0) >= 0.5 || sum(h, AYT_TDE) >= 0.5,
  SOZ: (h) => sum(h, AYT_TDE) >= 0.5 || sum(h, AYT_SB2) >= 0.5,
};
function ykaSp(k: string, ham: number) { const [m, sd] = YKS_PARAMS.stats[k]; return 50 + (10 * (ham - m)) / sd; }
function weighted(type: string, h: Record<string, number>) {
  const tyt = Object.entries(W_TYT).reduce((a, [k, w]) => a + (w / 100) * ykaSp(k, h[k] ?? 0), 0);
  if (type === "TYT") return tyt;
  return 0.4 * tyt + Object.entries(W_AYT[type]).reduce((a, [k, w]) => a + (w / 100) * ykaSp(k, h[k] ?? 0), 0);
}
// ÖSYM A puanlarını adayların en düşük/en yüksek değerine göre 100-500'e dönüştürür. Gerçek uç değerler
// yayımlanmadığı için uçlar "tüm testler 0 net" ve "tüm testler tam net" olarak alınır (yaklaşım).
export function yksScaled(type: string, ham: Record<string, number>, q: Record<string, number>) {
  const keys = [...Object.keys(W_TYT), ...(type === "TYT" ? [] : Object.keys(W_AYT[type]))];
  const lo = weighted(type, {}), hi = weighted(type, Object.fromEntries(keys.map((k) => [k, q[k]])));
  const a = weighted(type, ham);
  return Math.min(500, Math.max(100, 100 + (400 * (a - lo)) / (hi - lo)));
}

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
    method: "standart",
    types: [
      { key: "TYT", name: "TYT", base: 0, coef: {} }, { key: "SAY", name: "Sayısal", base: 0, coef: {} },
      { key: "EA", name: "Eşit Ağırlık", base: 0, coef: {} }, { key: "SOZ", name: "Sözel", base: 0, coef: {} },
    ],
    note: "2025-YKS Kılavuzu yöntemiyle: her testin standart puanı, Tablo 1C/1E ağırlıkları (TYT: Türkçe %33, Sosyal %17, Temel Mat. %33, Fen %17; SAY/EA/SÖZ'de TYT %40), 100-500 dönüşümü ve 0,12 × OBP. TYT puanı için Türkçe veya Temel Matematik'ten en az 0,5 net; SAY/EA/SÖZ için ilgili AYT testlerinden en az 0,5 net gerekir. DİL puanı (YDT) henüz hesaplanmıyor.",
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
  const std = cfg.method === "standart", qs = Object.fromEntries(cfg.sections.map((x) => [x.key, x.q]));
  const tytOk = !std || RULE.TYT(nets);
  const scores = cfg.types.map((t) => {
    const raw = std ? yksScaled(t.key, nets, qs) : t.base + Object.entries(t.coef).reduce((a, [k, c]) => a + c * Math.max(0, nets[k] ?? 0), 0);
    const ham = Math.round(Math.min(cfg.max, Math.max(0, raw)) * 100) / 100;
    const valid = tytOk && (std ? (t.key === "TYT" || RULE[t.key](nets)) : (!t.requires || t.requires.some((k) => (nets[k] ?? 0) > 0)));
    return { key: t.key, name: t.name, valid, ham: valid ? ham : null, total: valid ? Math.round((ham + obp) * 100) / 100 : null,
      passed: cfg.pass != null && valid ? ham >= cfg.pass : null };
  });
  const totalNet = Math.round(rows.reduce((a, r) => a + r.net, 0) * 100) / 100;
  return { rows, totalNet, obp, scores };
}
