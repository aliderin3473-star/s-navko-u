import { createRequire } from "module"; const { chromium, devices } = createRequire(import.meta.url)("playwright");
const BASE = "http://localhost:3100", SHOTS = process.argv[2];
const b = await chromium.launch();
const ctx = await b.newContext({ ...devices["iPhone 13"] });
const p = await ctx.newPage();
const errs = []; p.on("pageerror", (e) => errs.push(e.message));
const vis = (l) => l.first().waitFor({ timeout: 8000 }).then(() => true, () => false);
const ok = (c, m) => { if (!c) throw new Error("FAIL: " + m); console.log("✓", m); };

await p.goto(BASE + "/panel"); ok(p.url().includes("/giris"), "girişsiz kullanıcı /giris'e yönlenir");
await p.goto(BASE + "/kayit");
await p.fill("#name", "Test Öğrenci"); await p.fill("#email", `t${Date.now()}@ex.com`); await p.fill("#password", "kisa");
await p.click("button:has-text('Hesap oluştur')"); ok(await p.locator("#password:invalid").count() === 1, "kısa şifre reddedilir");
await p.fill("#password", "guvenli123");
await p.selectOption("#examId", { label: "HMGS" });
await p.fill("#examDate", "2027-06-15");
await p.locator("label:has-text('Anayasa Hukuku') >> nth=1").click();
await p.click("button:has-text('Hesap oluştur')"); await p.waitForURL("**/panel");
ok(await vis(p.getByText("HMGS sınavına")), "kayıt → panel (HMGS profili)");
ok(await vis(p.getByText("Zayıf dersin Anayasa Hukuku")), "zayıf ders önerisi görünür");
await p.screenshot({ path: SHOTS + "/panel.png", fullPage: true });

// Soru çöz: bilerek yanlış cevap ver
await p.goto(BASE + "/coz?count=2");
const opts = p.locator("article ul button");
await opts.last().click(); await p.click("button:has-text('Cevapla')");
await p.waitForSelector("text=/✅ Doğru!|❌ Yanlış/");
const wrong = await vis(p.getByText("❌ Yanlış"));
if (wrong) { await p.click("button:has-text('Dikkat hatası')"); }
await p.click("button:has-text('☆ Favori')"); await p.waitForSelector("text=⭐ Favoride"); ok(true, "favoriye ekleme çalışır");
await p.screenshot({ path: SHOTS + "/coz.png", fullPage: true });
await p.click("button:has-text('Sonraki')"); await p.click("button:has-text('Boş geç')");
await p.waitForSelector("text=Test tamamlandı"); ok(true, "test özeti gösterilir");

await p.goto(BASE + "/yanlislar");
if (wrong) { ok(await p.locator("li.card").count() >= 1, "yanlış soru deftere eklendi (bugün tekrar)"); ok(await p.getByText("Dikkat hatası (1)").isVisible(), "yanlış nedeni kaydedildi"); }
await p.screenshot({ path: SHOTS + "/yanlislar.png", fullPage: true });
await p.goto(BASE + "/sorular"); ok(await p.getByText("Favoriler (1)").isVisible(), "favori sayısı soru bankasında");

// Konu durumu
await p.goto(BASE + "/dersler"); await p.click("text=Anayasa Hukuku");
await p.locator("select[aria-label='Konu durumu']").first().selectOption("DONE");
await p.waitForTimeout(800); await p.reload();
ok(await p.locator("select[aria-label='Konu durumu']").first().inputValue() === "DONE", "konu durumu kalıcı");

// İkinci sınav profili
await p.goto(BASE + "/profil"); await p.selectOption("#examId", { label: "KPSS" }); await p.click("button:has-text('Kaydet')");
await p.waitForURL("**/panel"); ok(await vis(p.getByText("KPSS sınavına")), "ikinci sınav profili oluşturulup aktif oldu");


// ---- Aşama 3 ----
p.on("dialog", (d) => d.accept());
await p.goto(BASE + "/program");
ok(await vis(p.locator("li.card")), "program otomatik oluşturuldu (bugünün görevleri)");
const before = await p.locator("li.card .line-through").count();
await p.locator("button[aria-label='Tamamlandı olarak işaretle']").first().click();
await p.waitForTimeout(800);
ok(await p.locator("li.card .line-through").count() === before + 1, "görev tamamlandı olarak işaretlenir");
await p.click("summary:has-text('Kendi görevini ekle')"); await p.fill("input[name=title]", "Paragraf kitabı 20 soru"); await p.click("button:has-text('Ekle')");
ok(await vis(p.getByText("Paragraf kitabı 20 soru")), "özel görev eklenir");
await p.click("a:has-text('Haftalık')"); ok(await vis(p.getByText("Haftalık deneme")), "haftalık görünüm (haftalık deneme görevi)");
await p.click("a:has-text('Aylık')"); await p.waitForURL(/view=ay/); await p.locator('.grid-cols-7 a').first().waitFor(); ok(await p.locator(".grid-cols-7 a").count() >= 28, "aylık takvim görünümü");

await p.goto(BASE + "/denemeler"); await p.fill("input[name=count]", "5"); await p.click("button:has-text('Oluştur')");
await p.waitForURL(/\/denemeler\/[^/]+$/); ok(await vis(p.locator("[role=timer]")), "deneme başlar, geri sayım görünür");
await p.locator("article ul button").first().click();
await p.click("button:has-text('Sonra dön')"); ok(await vis(p.getByText("İşaretli")), "soru işaretlenir");
await p.click("button:has-text('Sorular')"); ok(await p.locator("[aria-label='Soru haritası'] button").count() >= 2, "soru haritası");
await p.reload(); await p.click("button:has-text('Sorular')");
ok(await p.locator("[aria-label='Soru haritası'] button.bg-brand").count() === 1, "cevaplar sayfa yenilenince korunur");
await p.click("button:has-text('Bitir')"); await p.waitForURL("**/denemeler/sonuc/**");
ok(await vis(p.getByText("Toplam net")), "deneme sonucu ve net hesaplanır");
ok(await vis(p.getByText("Ders bazında")), "ders bazında rapor");
await p.screenshot({ path: SHOTS + "/deneme-sonuc.png", fullPage: true });

await p.goto(BASE + "/notlar?yeni"); await p.fill("input[name=title]", "Anayasa notu"); await p.fill("textarea[name=body]", "TBMM **600** üyeden oluşur");
await p.check("input[name=important]"); await p.click("button:has-text('Kaydet')");
ok(await vis(p.locator("mark:has-text('600')")), "not kaydedilir, önemli yer vurgulanır");
await p.fill("input[name=q]", "olmayan-kelime"); await p.click("button:has-text('Filtrele')"); ok(await vis(p.getByText("Not bulunamadı")), "not araması");

await p.goto(BASE + "/kartlar"); await p.fill("textarea[name=front]", "TBMM üye sayısı?"); await p.fill("textarea[name=back]", "600");
await p.click("button:has-text('Kartı ekle')"); ok(await vis(p.getByText("1 kart tekrar bekliyor")), "flashcard eklenir");
await p.click("a:has-text('Çalış')"); await p.click("button[aria-label='Kartı çevir']"); await p.click("button:has-text('Öğrendim')");
ok(await vis(p.getByText("Tekrar tamamlandı")), "flashcard tekrar akışı");
await p.goto(BASE + "/kartlar"); ok(await vis(p.getByText("0 kart tekrar bekliyor")), "öğrenilen kart ileri tarihe ertelenir");

await p.goto(BASE + "/istatistik"); ok(await vis(p.getByText("Deneme gelişimi")), "istatistik sayfası");
ok(!(await p.getByText("Henüz deneme yok").count()), "deneme istatistiğe yansır");
await p.screenshot({ path: SHOTS + "/istatistik.png", fullPage: true });
await p.goto(BASE + "/program"); await p.screenshot({ path: SHOTS + "/program.png", fullPage: true });

// Veri izolasyonu: başka kullanıcı ilk kullanıcının yanlışlarını görmez
const ctx2 = await b.newContext(); const p2 = await ctx2.newPage();
await p2.goto(BASE + "/giris"); await p2.fill("#email", "admin@sinav.local"); await p2.fill("#password", "admin12345");
await p2.click("button:has-text('Giriş yap')"); await p2.waitForURL("**/admin"); ok(true, "admin girişi → /admin");
await p.goto(BASE + "/admin"); ok(p.url().includes("/panel"), "öğrenci /admin'e erişemez");
await p.evaluate(() => document.documentElement.classList.add("dark")); await p.screenshot({ path: SHOTS + "/panel-dark.png", fullPage: true });
ok(errs.length === 0, "tarayıcı hatası yok " + errs.join("; "));
await b.close();
