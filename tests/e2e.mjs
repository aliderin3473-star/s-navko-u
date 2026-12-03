import { createRequire } from "module"; const req = createRequire(import.meta.url); const { chromium, devices } = req("playwright"); const ExcelJS = req("exceljs");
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
await p.click("button:has-text('Hesap oluştur')"); await p.waitForTimeout(400);
ok(p.url().includes("/kayit") && await p.locator("input[name=consent]:invalid").count() === 1, "aydınlatma metni onayı olmadan kayıt olunamaz");
await p.check("input[name=consent]");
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
await p.goto(BASE + "/analiz"); ok(await vis(p.getByRole("heading", { name: "Eksik Analizi" })), "eksik analizi sayfası açılır");
ok(await vis(p.getByText("Ders ders durumun")) && await vis(p.getByText("Anayasa Hukuku").first()), "ders ders durum listelenir");
await p.screenshot({ path: SHOTS + "/analiz.png", fullPage: true });
if (wrong) { ok(await p.getByTestId("weak-topic").count() >= 1, "yanlış yapılan konu eksik olarak bildirilir"); ok(await vis(p.getByText("Dikkat hatası")), "yanlış nedeni analizde"); await p.getByTestId("weak-topic").first().getByText("10 soru çöz").click(); await p.waitForURL(/topicId=/); ok(true, "eksik konudan teste geçilir"); }
await p.goto(BASE + "/sorular"); ok(await p.getByText("Favoriler (1)").isVisible(), "favori sayısı soru bankasında");
await p.goto(BASE + "/puan"); ok(await p.locator("#ps-exam").inputValue() === "HMGS", "puan hesaplama profildeki sınavla açılır");
await p.fill("input[aria-label='Hukuk ve hukuk dışı sorular doğru']", "90"); await p.fill("input[aria-label='Hukuk ve hukuk dışı sorular yanlış']", "8");
ok(await p.getByTestId("net-hk").innerText() === "88" && (await p.getByTestId("score-HMGS").innerText()).includes("73,33") && (await p.getByTestId("score-HMGS").innerText()).includes("Barajı geçiyor"), "HMGS net ve tahmini puan (4 yanlış 1 doğru)");
await p.selectOption("#ps-exam", "YKS"); await p.fill("input[aria-label='Türkçe doğru']", "30"); await p.fill("input[aria-label='Türkçe yanlış']", "4"); await p.fill("#ps-dip", "85");
ok(await p.getByTestId("net-tr").innerText() === "29" && (await p.getByTestId("score-TYT").innerText()).includes("OBP 51") && (await p.getByTestId("score-SAY").innerText()).includes("Hesaplanmadı"), "YKS: TYT puanı + OBP, AYT'siz SAY hesaplanmaz");
await p.screenshot({ path: SHOTS + "/puan.png", fullPage: true });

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

// ---- Aşama 5 ----
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF");
await p.goto(BASE + "/kutuphane"); await p.click("summary:has-text('Kaynak ekle')");
await p.fill("form input[name=title]", "Sahte exe"); await p.setInputFiles("#file", { name: "virus.pdf", mimeType: "application/pdf", buffer: Buffer.from("MZ\x90\x00 not a pdf") });
await p.click("button:has-text('Ekle')"); ok(await vis(p.getByText("Desteklenmeyen dosya türü")), "uzantısı .pdf olan sahte dosya reddedilir");
await p.fill("form input[name=title]", "Anayasa özet PDF"); await p.setInputFiles("#file", { name: "ozet.pdf", mimeType: "application/pdf", buffer: PDF });
await p.click("button:has-text('Ekle')"); ok(await vis(p.getByText("Kaynak eklendi")), "PDF yüklenir");
await p.fill("form input[name=title]", "Ders videosu"); await p.fill("input[name=url]", "https://www.youtube.com/watch?v=abc123"); await p.click("button:has-text('Ekle')");
await p.reload(); ok(await vis(p.getByText("Anayasa özet PDF")) && await vis(p.getByText("Ders videosu")), "kaynaklar listelenir");
const fileHref = await p.locator("a[href^='/api/files/']").first().getAttribute("href");
const own = await p.request.get(BASE + fileHref); ok(own.status() === 200 && (await own.body()).subarray(0, 5).toString() === "%PDF-", "sahibi dosyayı görüntüler");
await p.locator("button[aria-label='Favorilere ekle']").first().click(); await p.waitForTimeout(500);
await p.click("a:has-text('Favoriler')"); await p.waitForURL(/fav=1/); ok(await p.locator("li.card").count() === 1, "favori filtresi");
await p.click("a:has-text('Video')"); await p.waitForURL(/kind=VIDEO/); await p.locator("li.card").first().waitFor(); ok(await p.locator("li.card").count() === 1 && await vis(p.getByText("Ders videosu")) && !(await p.getByText("Anayasa özet PDF").count()), "tür filtresi (yalnız video)");
const ctx3 = await b.newContext(); const p3 = await ctx3.newPage();
await p3.goto(BASE + "/kayit"); await p3.fill("#name", "Başka Öğrenci"); await p3.fill("#email", `o${Date.now()}@ex.com`); await p3.fill("#password", "guvenli123"); await p3.check("input[name=consent]");
await p3.click("button:has-text('Hesap oluştur')"); await p3.waitForURL("**/panel");
ok((await p3.request.get(BASE + fileHref)).status() === 404, "başka öğrenci dosyaya erişemez (izolasyon)");
await p3.goto(BASE + "/kutuphane"); ok(!(await p3.getByText("Anayasa özet PDF").count()), "başka öğrencinin kütüphanesinde görünmez");
ok((await p3.request.get(BASE + "/api/files/olmayan")).status() === 404, "olmayan dosya 404");
await ctx3.close();

await p.goto(BASE + "/notlar?yeni"); await p.fill("input[name=title]", "Görselli not"); await p.fill("textarea[name=body]", "şema");
await p.setInputFiles("#images", { name: "a.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64") });
await p.click("button:has-text('Kaydet')"); ok(await vis(p.locator("img[alt='Not görseli']")), "nota görsel eklenir");

await p.clock.install();
await p.goto(BASE + "/odak"); await p.click("button[aria-label='Ayarlar']"); await p.locator("label:has-text('Çalışma') input").fill("1");
await p.click("button:has-text('Başlat')"); await p.clock.runFor(62000); await p.waitForTimeout(1500);
ok(await vis(p.getByText("Kısa mola · 1 pomodoro")), "pomodoro tamamlanır, molaya geçer");
await p.reload(); ok(await vis(p.getByText("Genel çalışma")), "odak oturumu geçmişe kaydedilir");
await p.screenshot({ path: SHOTS + "/odak.png", fullPage: true });

await p.goto(BASE + "/bildirimler"); ok(await vis(p.getByText("Bugünün görevleri")), "bekleyen görev bildirimi üretilir");
ok(await vis(p.getByText(/Yeni rozet/)), "rozet bildirimi");
await p.click("summary:has-text('Bildirim tercihleri')"); await p.uncheck("input[name=weeklyReport]"); await p.click("button:has-text('Kaydet')");
await p.reload(); await p.click("summary:has-text('Bildirim tercihleri')"); ok(!(await p.isChecked("input[name=weeklyReport]")), "bildirim tercihi kaydedilir");
await p.click("button:has-text('Tümünü okundu say')"); await p.waitForTimeout(500); ok(!(await p.getByText("Tümünü okundu say").count()), "bildirimler okundu işaretlenir");

await p.goto(BASE + "/rozetler"); ok(await vis(p.getByText("Bu haftanın hedefi")), "rozet/seviye sayfası");
ok(await p.locator(".card:has-text('İlk Deneme')").first().evaluate((e) => !e.className.includes("grayscale")), "kazanılan rozet açık görünür");

await p.goto(BASE + "/abonelik"); ok(await vis(p.getByText("Mevcut plan: Ücretsiz")), "abonelik sayfası (ücretsiz)");
await p.locator("form:has-text('Yıllık') button").click(); await p.waitForURL(/odeme=basarili/);
ok(await vis(p.getByText("Mevcut plan: Premium")), "test ödemesiyle premium aktif");
ok(await vis(p.getByText("Ödendi")), "ödeme geçmişi");
const cronNo = await p.request.post(BASE + "/api/cron/notifications"); ok(cronNo.status() === 401, "cron uç noktası gizli anahtar olmadan reddedilir");
const cronOk = await p.request.post(BASE + "/api/cron/notifications?evening=1", { headers: { authorization: "Bearer dev-cron-secret" } });
ok(cronOk.status() === 200 && (await cronOk.json()).processed > 0, "cron tüm öğrenciler için bildirim üretir");

// Veri izolasyonu: başka kullanıcı ilk kullanıcının yanlışlarını görmez
const ctx2 = await b.newContext(); const p2 = await ctx2.newPage();
await p2.goto(BASE + "/giris"); await p2.fill("#email", "admin@sinav.local"); await p2.fill("#password", "admin12345");
await p2.click("button:has-text('Giriş yap')"); ok(await vis(p2.getByText("yalnızca yönetim panelinden")), "yönetici öğrenci uygulamasına giriş yapamaz");
await p2.goto(BASE + "/admin"); ok(p2.url().includes("/admin/giris"), "oturumsuz /admin → yönetici giriş sayfası");
await p2.fill("#email", "admin@sinav.local"); await p2.fill("#password", "admin12345");
await p2.click("button:has-text('Giriş yap')"); await p2.waitForURL("**/admin"); ok(true, "yönetici girişi ayrı sayfadan → /admin");
ok((await p2.context().cookies()).some((c) => c.name === "asid" && c.sameSite === "Strict") && !(await p2.context().cookies()).some((c) => c.name === "sid"), "yönetici ayrı, sıkı oturum çerezi alır");
await p.goto(BASE + "/admin"); ok(p.url().includes("/admin/giris"), "öğrenci oturumu yönetim paneline geçmez");

// ---- Aşama 6: yönetim paneli ----
ok((await p.request.get(BASE + "/api/admin/template?format=csv")).status() === 401, "öğrenci şablon/admin API'sine erişemez");
await p.goto(BASE + "/admin/sorular"); ok(p.url().includes("/admin/giris"), "öğrenci admin alt sayfalarına erişemez");
await p.goto(BASE + "/admin/giris"); await p.fill("#email", (await (await p.request.get(BASE + "/api/hesap/veri")).json()).data.email); await p.fill("#password", "guvenli123");
await p.click("button:has-text('Giriş yap')"); ok(await vis(p.getByText("yönetim yetkisi yok")), "öğrenci hesabı yönetim paneline giriş yapamaz");
const csvT = await p2.request.get(BASE + "/api/admin/template?format=csv"); ok(csvT.status() === 200 && (await csvT.text()).includes("ders;konu;alt_konu"), "CSV şablonu indirilir");
const xT = await p2.request.get(BASE + "/api/admin/template?format=xlsx"); ok(xT.status() === 200 && (await xT.body()).subarray(0, 2).toString() === "PK", "Excel şablonu indirilir");
const H = "ders;konu;alt_konu;tur;zorluk;soru;A;B;C;D;E;dogru;aciklama;kaynak;koken;telif;gorsel_url";
const uniq = Date.now();
const csv = [H,
  `Tarih;Kurtuluş Savaşı;Kongreler;TEK;KOLAY;Erzurum Kongresi hangi yıl toplandı? (${uniq});1918;1919;1920;1921;;B;Erzurum Kongresi 23 Temmuz 1919'da toplandı.;Özgün;OZGUN;;`,
  `matematik;problemler;;ÇOKLU;ZOR;Hangileri asal sayıdır? (${uniq});2;4;5;9;;A,C;2 ve 5 asaldır.;Özgün;OZGUN;;`,
  `Türkçe;Paragraf;;DY;ORTA;"Paragrafın ana düşüncesi; yazarın asıl vermek istediği iletidir (${uniq})";;;;;;A;Tanım gereği doğrudur.;Özgün;OZGUN;;`,
  `Kimya;Atom;;TEK;ORTA;Olmayan ders sorusu (${uniq});a;b;;;;A;x;y;OZGUN;;`,
  `Tarih;Kurtuluş Savaşı;;TEK;ORTA;TBMM hangi tarihte açılmıştır?;23 Nisan 1920;29 Ekim 1923;;;;A;x;y;OZGUN;;`].join("\n");
await p2.goto(BASE + "/admin/aktar");
await p2.setInputFiles("input[name=file]", { name: "sorular.csv", mimeType: "text/csv", buffer: Buffer.from("﻿" + csv) });
await p2.click("button:has-text('Doğrula ve önizle')");
ok(await vis(p2.getByText("3 aktarılacak")), "CSV önizleme: 3 geçerli soru");
ok(await vis(p2.getByText("1 hatalı satır")) && await vis(p2.getByText(/Ders bulunamadı: "Kimya"/)), "hatalı satır satır numarasıyla gösterilir");
await p2.click("summary:has-text('Uyarılar')"); ok(await vis(p2.getByText("Bu soru sistemde zaten var")), "mevcut soru tekrar aktarılmaz");
await p2.click("button:has-text('3 soruyu aktar')"); ok(await vis(p2.getByText("3 soru başarıyla aktarıldı")), "CSV aktarımı tamamlanır");
const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet("S"); ws.addRow(H.split(";"));
ws.addRow(["Türkçe", "Sözcükte Anlam", "", "TEK", "KOLAY", `"Göz" sözcüğü hangisinde mecazdır? (${uniq})`, "Gözü ağrıyor", "Dolabın gözü", "Göz kapağı", "", "", "B", "Dolabın gözü: yan anlam/mecaz kullanım.", "Özgün", "OZGUN", "", ""]);
await p2.setInputFiles("input[name=file]", { name: "sorular.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: Buffer.from(await wb.xlsx.writeBuffer()) });
await p2.click("button:has-text('Doğrula ve önizle')"); ok(await vis(p2.getByText("1 aktarılacak")), "Excel (.xlsx) dosyası okunur");
await p2.click("button:has-text('1 soruyu aktar')"); ok(await vis(p2.getByText("1 soru başarıyla aktarıldı")), "Excel aktarımı tamamlanır");

await p2.goto(BASE + "/admin/sorular?q=" + uniq); ok(await p2.locator("tbody tr").count() === 4, "aktarılan sorular listede/aramada");
await p2.goto(BASE + "/admin/sorular/yeni");
await p2.selectOption("select[name=topicId]", { label: "Paragraf" }); await p2.fill("textarea[name=stem]", `Elle eklenen soru ${uniq}`);
await p2.fill("input[name=opt_A]", "Bir"); await p2.fill("input[name=opt_B]", "İki"); await p2.check("input[name=correct][value=B]");
await p2.fill("textarea[name=explanation]", "Açıklama"); await p2.fill("input[name=source]", "Özgün");
await p2.click("button:has-text('Kaydet')"); await p2.waitForURL(/kaydedildi=1/); ok(await vis(p2.getByText(`Elle eklenen soru ${uniq}`)), "form ile soru eklenir");
await p2.goto(BASE + "/admin/sorular/yeni"); await p2.selectOption("select[name=topicId]", { label: "Paragraf" }); await p2.fill("textarea[name=stem]", "Doğrusu işaretlenmemiş soru");
await p2.fill("input[name=opt_A]", "x"); await p2.fill("input[name=opt_B]", "y"); await p2.fill("textarea[name=explanation]", "a"); await p2.fill("input[name=source]", "b");
await p2.click("button:has-text('Kaydet')"); ok(await vis(p2.getByText("Doğru cevabı işaretleyin")), "geçersiz soru formu reddedilir");
await p2.goto(BASE + "/admin/sorular?q=" + encodeURIComponent(`Elle eklenen soru ${uniq}`)); await p2.click("tbody button:has-text('Aktif')");
await p2.waitForTimeout(600); ok(await vis(p2.locator("tbody button:has-text('Pasif')")), "soru pasifleştirilir");

await p2.goto(BASE + "/admin/icerik"); await p2.click("a:has-text('KPSS')"); await p2.click("a:has-text('Tarih')"); await p2.click("a:has-text('Kurtuluş Savaşı')");
await p2.fill("textarea[name=content]", "## Kongreler\n\nErzurum ve Sivas kongreleri milli birliği sağlamıştır."); await p2.click("button:has-text('Kaydet') >> nth=-1");
await p2.waitForTimeout(800);
await p.goto(BASE + "/dersler"); await p.click("a:has-text('Tarih')"); await p.click("summary:has-text('Konu anlatımı')");
ok(await vis(p.getByText("milli birliği sağlamıştır")), "admin konu anlatımı öğrenciye görünür");
ok(await vis(p.getByText("Kongreler").first()), "aktarımda oluşturulan alt konu görünür");

await p.goto(BASE + "/profil"); await p.click("summary:has-text('Geri bildirim gönder')"); await p.fill("textarea[name=message]", `Harika uygulama ${uniq}`); await p.click("form:has(textarea[name=message]) button");
ok(await vis(p.getByText("geri bildirimin bize ulaştı")), "öğrenci geri bildirim gönderir");
await p2.goto(BASE + "/admin/geri-bildirim"); ok(await vis(p2.getByText(`Harika uygulama ${uniq}`)), "admin geri bildirimi görür");
await p2.locator(`.card:has-text('Harika uygulama ${uniq}') button:has-text('Çözüldü')`).click(); await p2.waitForTimeout(600);
ok(!(await p2.getByText(`Harika uygulama ${uniq}`).count()), "geri bildirim çözüldü olarak kapatılır");

await p2.goto(BASE + "/admin/bildirim"); await p2.fill("input[name=title]", `Duyuru ${uniq}`); await p2.fill("textarea[name=body]", "Yeni denemeler eklendi"); await p2.click("button:has-text('Gönder')");
ok(await vis(p2.getByText(/öğrenciye gönderildi/)), "toplu bildirim gönderilir");
await p.goto(BASE + "/bildirimler"); ok(await vis(p.getByText(`Duyuru ${uniq}`)), "öğrenci toplu bildirimi alır");

const ctx4 = await b.newContext(); const p4 = await ctx4.newPage(); const e4 = `ban${uniq}@ex.com`;
await p4.goto(BASE + "/kayit"); await p4.fill("#name", "Askı Test"); await p4.fill("#email", e4); await p4.fill("#password", "guvenli123"); await p4.check("input[name=consent]"); await p4.click("button:has-text('Hesap oluştur')"); await p4.waitForURL("**/panel");
await p2.goto(BASE + "/admin/kullanicilar?q=" + e4); await p2.click("button:has-text('Askıya al')"); await p2.waitForTimeout(600);
await p4.goto(BASE + "/panel"); ok(p4.url().includes("/giris"), "askıya alınan kullanıcının oturumu düşer");
await p4.fill("#email", e4); await p4.fill("#password", "guvenli123"); await p4.click("button:has-text('Giriş yap')"); ok(await vis(p4.getByText("askıya alınmış")), "askıdaki kullanıcı giriş yapamaz");
await ctx4.close();
await p2.goto(BASE + "/admin/loglar"); ok(await vis(p2.getByText("question.import.done").first()) && await vis(p2.getByText("user.disable").first()), "yönetici işlemleri loglanır");
await p2.setViewportSize({ width: 1280, height: 900 }); await p2.goto(BASE + "/admin/sorular"); await p2.screenshot({ path: SHOTS + "/admin-sorular.png" });
await p2.goto(BASE + "/admin"); await p2.screenshot({ path: SHOTS + "/admin-pano.png" });

await p.evaluate(() => document.documentElement.classList.add("dark")); await p.screenshot({ path: SHOTS + "/panel-dark.png", fullPage: true });
// --- Çevrimdışı cevap kuyruğu ---
await p.goto(BASE + "/coz?count=3");
const attemptsBefore = (await (await p.request.get(BASE + "/api/hesap/veri")).json()).data.attempts.length;
await ctx.setOffline(true);
await p.locator("article ul button").first().click(); await p.click("button:has-text('Cevapla')");
ok(await vis(p.getByText("Çevrimdışı kaydedildi")), "çevrimdışı cevap kuyruğa alınır");
ok(await vis(p.getByText(/Çevrimdışısın.*1 cevap/)), "çevrimdışı uyarısı ve bekleyen sayı görünür");
await ctx.setOffline(false);
ok(await vis(p.getByText("Çevrimdışı verdiğin 1 cevap kaydedildi")), "bağlantı gelince kuyruk gönderilir");
const attemptsAfter = (await (await p.request.get(BASE + "/api/hesap/veri")).json()).data.attempts.length;
ok(attemptsAfter === attemptsBefore + 1, "çevrimdışı cevap sunucuya kaydedildi");
ok(await p.evaluate(() => JSON.parse(localStorage.getItem("sinav:pending-answers") || "[]").length) === 0, "kuyruk boşaldı");

// --- Hata sayfaları ve sağlık kontrolü ---
const health = await p.request.get(BASE + "/api/health"); const hj = await health.json();
ok(health.status() === 200 && hj.status === "ok" && hj.db === "ok", "sağlık kontrolü veritabanını doğrular");
await p.goto(BASE + "/olmayan-sayfa-xyz"); ok(await vis(p.getByText("Sayfa bulunamadı")), "özel 404 sayfası");
await p.goto(BASE + "/gizlilik"); ok(await vis(p.getByText("Kişisel Verilerin İşlenmesine İlişkin Aydınlatma Metni")), "gizlilik sayfası açılır");

// --- KVKK: veri indirme ve hesap silme ---
const anon = await b.newContext(); ok((await anon.request.get(BASE + "/api/hesap/veri")).status() === 401, "veri indirme giriş gerektirir"); await anon.close();
const ex = await p.request.get(BASE + "/api/hesap/veri"); const exText = await ex.text(); const exJ = JSON.parse(exText);
ok(ex.status() === 200 && (ex.headers()["content-disposition"] || "").includes("attachment") && exJ.data.email && exJ.data.consentVersion, "öğrenci verilerini JSON olarak indirir (rıza sürümü dahil)");
ok(!exText.includes("passwordHash") && !exText.includes("$2"), "dışa aktarımda şifre özeti yok");
const myEmail = exJ.data.email;
await p.goto(BASE + "/profil"); await p.click("button:has-text('Hesabımı sil')");
await p.fill("#del-pw", "yanlis-sifre"); await p.fill("#del-confirm", "SİL"); await p.click("button:has-text('Kalıcı olarak sil')");
ok(await vis(p.getByText("Şifre hatalı.")), "yanlış şifreyle hesap silinmez");
await p.fill("#del-pw", "guvenli123"); await p.fill("#del-confirm", "SİL"); await p.click("button:has-text('Kalıcı olarak sil')");
await p.waitForURL("**/giris?hesap=silindi"); ok(await vis(p.getByText("kalıcı olarak silindi")), "hesap silinir ve oturum kapanır");
const { existsSync, readdirSync } = await import("fs");
const udir = `storage/${exJ.data.id}`;
ok(exJ.data.files.length > 0 && (!existsSync(udir) || readdirSync(udir).length === 0), "silinen hesabın yüklediği dosyalar diskten kaldırıldı");
await p.fill("#email", myEmail); await p.fill("#password", "guvenli123"); await p.click("button:has-text('Giriş yap')");
ok(await vis(p.getByText("E-posta veya şifre hatalı")), "silinen hesapla giriş yapılamaz");

ok(errs.length === 0, "tarayıcı hatası yok " + errs.join("; "));
await b.close();
