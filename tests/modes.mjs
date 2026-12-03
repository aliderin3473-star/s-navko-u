// İki ayrı yayın modunu doğrular: öğrenci uygulaması (APP_MODE=student) ve yönetim paneli (APP_MODE=admin).
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [STUDENT, ADMIN] = ["http://localhost:3101", "http://localhost:3102"];
const ok = (c, m) => { if (!c) throw new Error("FAIL: " + m); console.log("✓", m); };
const b = await chromium.launch();
const p = await (await b.newContext()).newPage();

// Öğrenci uygulaması
let r = await p.goto(STUDENT + "/admin"); ok(r.status() === 404 && await p.getByText("Sayfa bulunamadı").count() > 0, "öğrenci uygulamasında /admin yok (404)");
r = await p.goto(STUDENT + "/admin/giris"); ok(r.status() === 404, "öğrenci uygulamasında yönetici girişi yok (404)");
ok((await p.request.get(STUDENT + "/api/admin/template?format=csv")).status() === 404, "öğrenci uygulamasında yönetim API'si yok");
await p.goto(STUDENT + "/giris"); ok(await p.getByText("Tekrar hoş geldin").count() > 0, "öğrenci girişi açık");
ok((await p.request.get(STUDENT + "/api/health")).status() === 200, "öğrenci uygulaması sağlık kontrolü");

// Yönetim paneli
await p.goto(ADMIN + "/"); ok(p.url().includes("/admin/giris"), "panel kök adresi yönetici girişine gider");
await p.goto(ADMIN + "/kayit"); ok(p.url().includes("/admin/giris"), "panelde öğrenci kayıt sayfası yok");
ok((await p.request.get(ADMIN + "/api/hesap/veri")).status() === 404, "panelde öğrenci API'si yok");
await p.fill("#email", "admin@sinav.local"); await p.fill("#password", process.env.ADMIN_PW ?? "admin12345"); await p.click("button:has-text('Giriş yap')");
await p.waitForURL("**/admin"); ok(await p.getByText("Yönetim").first().count() > 0, "yönetici panele giriş yapar");
await p.goto(ADMIN + "/admin/aktar"); ok(await p.getByText(/Toplu/).first().count() > 0, "toplu aktarım sayfası açılır");
ok((await p.request.get(ADMIN + "/api/admin/template?format=csv")).status() === 200, "panelde şablon indirilir");
await p.goto(ADMIN + "/panel"); ok(p.url().endsWith("/admin"), "panelde öğrenci sayfaları açılmaz");
await b.close();
