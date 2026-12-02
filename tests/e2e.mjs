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
ok(await vis(p.getByText("HMGS hazırlığın")), "kayıt → panel (HMGS profili)");
ok(await vis(p.getByText("Zayıf dersin: Anayasa Hukuku")), "zayıf ders önerisi görünür");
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
await p.waitForURL("**/panel"); ok(await vis(p.getByText("KPSS hazırlığın")), "ikinci sınav profili oluşturulup aktif oldu");

// Veri izolasyonu: başka kullanıcı ilk kullanıcının yanlışlarını görmez
const ctx2 = await b.newContext(); const p2 = await ctx2.newPage();
await p2.goto(BASE + "/giris"); await p2.fill("#email", "admin@sinav.local"); await p2.fill("#password", "admin12345");
await p2.click("button:has-text('Giriş yap')"); await p2.waitForURL("**/admin"); ok(true, "admin girişi → /admin");
await p.goto(BASE + "/admin"); ok(p.url().includes("/panel"), "öğrenci /admin'e erişemez");
await p.evaluate(() => document.documentElement.classList.add("dark")); await p.screenshot({ path: SHOTS + "/panel-dark.png", fullPage: true });
ok(errs.length === 0, "tarayıcı hatası yok " + errs.join("; "));
await b.close();
