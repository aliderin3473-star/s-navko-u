import { PrismaClient, Difficulty } from "@prisma/client";
import bcrypt from "bcryptjs";
const db = new PrismaClient();

// Yapı: sınav -> dersler -> konular. Sorular yalnızca test amaçlı ÖRNEK veridir.
const EXAMS: Record<string, { name: string; dur: number; pen: number; subjects: Record<string, string[]> }> = {
  YKS: { name: "YKS (TYT-AYT)", dur: 165, pen: 0.25, subjects: {
    "Matematik": ["Temel Kavramlar", "Sayı Basamakları", "Bölme-Bölünebilme", "Rasyonel Sayılar", "Problemler", "Fonksiyonlar"],
    "Türkçe": ["Sözcükte Anlam", "Cümlede Anlam", "Paragraf", "Ses Bilgisi", "Yazım Kuralları"],
    "Fizik": ["Hareket", "Kuvvet ve Newton Yasaları", "Enerji"],
    "Tarih": ["İlk Türk Devletleri", "Osmanlı Kuruluş", "Kurtuluş Savaşı"] } },
  KPSS: { name: "KPSS", dur: 130, pen: 0.25, subjects: {
    "Türkçe": ["Sözcükte Anlam", "Cümlede Anlam", "Paragraf", "Ses Bilgisi", "Yazım Kuralları", "Noktalama İşaretleri", "Sözcük Türleri"],
    "Matematik": ["Temel Kavramlar", "Sayı Basamakları", "Bölme-Bölünebilme", "Rasyonel Sayılar", "Üslü Sayılar", "Problemler", "Oran-Orantı", "Yüzde Problemleri"],
    "Tarih": ["İlk Türk Devletleri", "Osmanlı Kuruluş", "Kurtuluş Savaşı", "Atatürk İlkeleri", "Atatürk İnkılapları"],
    "Coğrafya": ["Türkiye'nin Coğrafi Konumu", "Türkiye'nin İklimi", "Türkiye'nin Yer Şekilleri", "Nüfus ve Yerleşme"],
    "Vatandaşlık": ["Anayasa Hukuku Temel", "Temel Hak ve Ödevler", "Yasama", "Yürütme", "Yargı"] } },
  HMGS: { name: "HMGS", dur: 150, pen: 0.25, subjects: {
    "Anayasa Hukuku": ["Temel Kavramlar", "Yasama", "Yürütme", "Yargı"], "Medeni Hukuk": ["Kişiler Hukuku", "Aile Hukuku"],
    "Borçlar Hukuku": ["Genel Hükümler"], "Ceza Hukuku": ["Genel Hükümler"] } },
  ALES: { name: "ALES", dur: 150, pen: 0.25, subjects: { "Sayısal": ["Temel Kavramlar", "Problemler"], "Sözel": ["Paragraf"] } },
  DGS: { name: "DGS", dur: 150, pen: 0.25, subjects: { "Sayısal": ["Temel Kavramlar"], "Sözel": ["Paragraf"] } },
  HAKIMLIK: { name: "Hakimlik-Savcılık", dur: 150, pen: 0.25, subjects: {
    "Anayasa Hukuku": ["Temel Kavramlar", "Yasama"], "Ceza Hukuku": ["Genel Hükümler"] } },
};

type Q = { s: string; t: string; d: Difficulty; stem: string; opts: string[]; ans: number[]; exp: string; type?: "SINGLE" | "MULTI" | "TRUE_FALSE" };
const SAMPLE: Q[] = [
  { s: "Matematik", t: "Temel Kavramlar", d: "EASY", stem: "Ardışık üç tam sayının toplamı 48 ise en büyüğü kaçtır?", opts: ["15", "16", "17", "18", "19"], ans: [2], exp: "n-1 + n + n+1 = 3n = 48 → n = 16. En büyük sayı 17'dir." },
  { s: "Matematik", t: "Bölme-Bölünebilme", d: "MEDIUM", stem: "4a5 üç basamaklı sayısı 9 ile tam bölünebiliyorsa a'nın alabileceği değerlerin toplamı kaçtır?", opts: ["0", "9", "18", "6", "3"], ans: [1], exp: "Rakamlar toplamı 9+a, 9'un katı olmalı → a = 0 veya a = 9. Toplam 0 + 9 = 9." },
  { s: "Matematik", t: "Problemler", d: "MEDIUM", stem: "Bir işi Ali 6 günde, Ayşe 12 günde bitiriyor. Birlikte kaç günde bitirirler?", opts: ["3", "4", "5", "6", "9"], ans: [1], exp: "1/6 + 1/12 = 3/12 = 1/4 → 4 gün." },
  { s: "Türkçe", t: "Yazım Kuralları", d: "EASY", stem: "\"de\" bağlacı ayrı yazılır.", opts: ["Doğru", "Yanlış"], ans: [0], exp: "Bağlaç olan 'de/da' her zaman ayrı yazılır.", type: "TRUE_FALSE" },
  { s: "Fizik", t: "Kuvvet ve Newton Yasaları", d: "MEDIUM", stem: "Aşağıdakilerden hangileri vektörel büyüklüktür? (Birden fazla seçin)", opts: ["Kuvvet", "Kütle", "Hız", "Sıcaklık"], ans: [0, 2], exp: "Kuvvet ve hız yön içerir; kütle ve sıcaklık skalerdir.", type: "MULTI" },
  { s: "Anayasa Hukuku", t: "Yasama", d: "EASY", stem: "1982 Anayasası'na göre (2017 değişikliği sonrası) TBMM kaç milletvekilinden oluşur?", opts: ["450", "500", "550", "600", "650"], ans: [3], exp: "AY m.75: TBMM, genel oyla seçilen 600 milletvekilinden oluşur." },
  { s: "Anayasa Hukuku", t: "Yürütme", d: "MEDIUM", stem: "Cumhurbaşkanının görev süresi kaç yıldır?", opts: ["4", "5", "6", "7"], ans: [1], exp: "AY m.101: Cumhurbaşkanının görev süresi 5 yıldır; en fazla iki defa seçilebilir." },
  { s: "Tarih", t: "Kurtuluş Savaşı", d: "EASY", stem: "TBMM hangi tarihte açılmıştır?", opts: ["23 Nisan 1920", "29 Ekim 1923", "30 Ağustos 1922", "19 Mayıs 1919"], ans: [0], exp: "TBMM 23 Nisan 1920'de Ankara'da açılmıştır." },
];

async function main() {
  const subjectIds: Record<string, string> = {};
  for (const [code, e] of Object.entries(EXAMS)) {
    const exam = await db.exam.upsert({ where: { code }, update: {}, create: { code, name: e.name, durationMin: e.dur, wrongPenalty: e.pen } });
    let i = 0;
    for (const [sName, topics] of Object.entries(e.subjects)) {
      const s = await db.subject.upsert({ where: { name: sName }, update: {}, create: { name: sName } });
      subjectIds[sName] = s.id;
      await db.examSubject.upsert({ where: { examId_subjectId: { examId: exam.id, subjectId: s.id } }, update: {}, create: { examId: exam.id, subjectId: s.id, order: i++ } });
      for (const [j, t] of topics.entries())
        await db.topic.upsert({ where: { subjectId_name: { subjectId: s.id, name: t } }, update: {}, create: { subjectId: s.id, name: t, order: j } });
    }
  }
  if ((await db.question.count()) === 0) {
    for (const q of SAMPLE) {
      const topic = await db.topic.findUniqueOrThrow({ where: { subjectId_name: { subjectId: subjectIds[q.s], name: q.t } } });
      await db.question.create({ data: {
        topicId: topic.id, difficulty: q.d, type: q.type ?? "SINGLE", stem: q.stem, explanation: q.exp,
        source: "Örnek veri (geliştirme)", origin: "ORIGINAL", license: "Platform özgün",
        options: { create: q.opts.map((text, k) => ({ label: String.fromCharCode(65 + k), text, isCorrect: q.ans.includes(k) })) },
      } });
    }
  }
  const pw = process.env.SEED_ADMIN_PASSWORD ?? "admin12345";
  await db.user.upsert({ where: { email: "admin@sinav.local" }, update: {}, create: { name: "Yönetici", email: "admin@sinav.local", role: "ADMIN", passwordHash: await bcrypt.hash(pw, 10) } });
  const ach = [["FIRST_Q", "İlk Adım", "İlk sorunu çözdün", 10], ["Q100", "Yüzlük", "100 soru çözdün", 50], ["STREAK7", "İstikrar", "7 gün üst üste çalıştın", 70], ["MASTER10", "Hata Avcısı", "10 yanlışını öğrendin", 50], ["MOCK1", "İlk Deneme", "İlk deneme sınavını tamamladın", 30],
    ["POMO10", "Odak Ustası", "10 pomodoro tamamladın", 40], ["GOAL1", "Hedef Tamam", "Günlük soru hedefini ilk kez tamamladın", 20],
    ["STREAK30", "Kararlı", "30 gün üst üste çalıştın", 150], ["Q1000", "Binlik", "1000 soru çözdün", 200]] as const;
  for (const [code, name, description, points] of ach) await db.achievement.upsert({ where: { code }, update: {}, create: { code, name, description, points } });
  console.log("seed ok");
}
main().finally(() => db.$disconnect());
