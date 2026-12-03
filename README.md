# SınavKoç — Akıllı Sınav Hazırlık Platformu

Next.js 15 (App Router) · TypeScript · PostgreSQL + Prisma · Tailwind v4 · PWA

## Kurulum
```bash
cp .env.example .env        # DATABASE_URL ve AUTH_SECRET'i doldurun
npm install
npx prisma migrate deploy
npm run db:seed             # sınav/ders/konu yapısı + örnek sorular + admin (admin@sinav.local / SEED_ADMIN_PASSWORD)
npm run dev
```

## Testler
- `npm test` — birim testleri (aralıklı tekrar, cevap kontrolü, net hesabı)
- `npm run build && npx next start -p 3100` ardından `npm run test:e2e` — mobil (iPhone 13) uçtan uca akış

## Durum
- [x] Aşama 1: şema (tüm temel tablolar), kayıt/giriş, roller, çoklu sınav profili, responsive + PWA kabuğu, tema
- [x] Aşama 2: ders/konu ve konu durumu, soru bankası + filtreler, çözüm motoru, yanlış defteri + SM-2 aralıklı tekrar
- [x] Aşama 3: çalışma programı (günlük/haftalık/aylık, aktarım), deneme sınavı + rapor, istatistikler, not defteri, flashcard (aralıklı tekrar)
- [ ] Aşama 4: AI öğretmen (ertelendi)
- [x] Aşama 5: kütüphane (güvenli yükleme), pomodoro, rozet/seviye/haftalık hedef, bildirimler (+Web Push, cron), abonelik (sağlayıcıdan bağımsız, kotalar)
- [x] Aşama 6: yönetim paneli (soru/içerik/kullanıcı/rapor/bildirim/kaynak/log), Excel-CSV toplu aktarım, güvenlik ve performans testleri

## Ortam değişkenleri (Aşama 5)
- `CRON_SECRET`: `POST /api/cron/notifications` (Bearer) — günde bir, akşam için `?evening=1`
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`: Web Push (`npx web-push generate-vapid-keys`)
- `PAYMENT_PROVIDER`: `mock` yalnızca geliştirmede çalışır (production'da ayrıca `ALLOW_MOCK_PAYMENTS=true` gerekir — sadece test sunucusu için). Gerçek sağlayıcı `src/lib/billing.ts` içindeki `PaymentProvider` arayüzüyle eklenir.
- `STORAGE_DIR`: yüklenen dosyalar (varsayılan `./storage`, public dışında)
- E2E (yalnız yerel test sunucusu): `ALLOW_DEV_SECRET=true ALLOW_MOCK_PAYMENTS=true npx next start -p 3100` ardından `npm run test:e2e`

## Üretim notları
- `AUTH_SECRET`: en az 32 karakter rastgele değer (`openssl rand -base64 48`); zayıfsa uygulama üretimde başlamaz.
- Ölçeklenme: uygulama durumsuzdur; yük için birden fazla örnek (ör. çekirdek başına bir) yük dengeleyici arkasında çalıştırılır.
  Bellek içi oran sınırlayıcı (`src/lib/ratelimit.ts`) çoklu örnekte Redis tabanlı sürüme taşınmalıdır. Prisma havuzu: `DATABASE_URL` içinde `connection_limit`.
- Performans testi (ayrı veritabanında): `DATABASE_URL=...sinav_perf npx tsx tests/perf/seed-perf.ts`, ardından `BASE=... AUTH_SECRET=... node tests/perf/load.mjs`.
- Bilinen bağımlılık uyarıları: Prisma CLI (yalnız geliştirme aracı, Prisma 7 geçişiyle kapanır), Next içindeki postcss (yalnız derleme zamanı; Next 16 geçişiyle kapanır), exceljs→uuid (orta).

## Üretim işletimi

- **KVKK:** Kayıtta aydınlatma metni onayı zorunlu; onay zamanı ve metin sürümü (`src/lib/legal.ts`) saklanır. `/gizlilik` sayfası bir **şablondur**, yayın öncesi hukuki inceleme ve veri sorumlusu bilgileri gerekir. Öğrenci Profil → Verilerim'den verilerini JSON olarak indirir (`/api/hesap/veri`, şifre özeti hariç) veya şifre + "SİL" onayıyla hesabını siler: tüm eğitim verileri ve yüklenen dosyalar silinir, ödeme kayıtları kişi bağı kopartılarak saklanır.
- **Çevrimdışı:** Soru çözerken bağlantı koparsa cevaplar tarayıcıda sıraya alınır ve bağlantı gelince otomatik gönderilir (`src/lib/offline-queue.ts`, `OfflineSync`). Değerlendirme yine sunucuda yapılır.
- **Hatalar:** Özel hata/404 sayfaları; sunucu hataları `instrumentation.ts` ile tek satır JSON olarak loglanır (`src/lib/log.ts`). Sağlık kontrolü: `GET /api/health` (veritabanı erişilemezse 503).
- **Yedekleme:** `scripts/backup.sh` (pg_dump, doğrulama, `KEEP_DAYS` sonrası otomatik silme) ve `scripts/restore.sh` (`CONFIRM=evet` gerektirir). Örnek zamanlama: `15 3 * * * cd /app && scripts/backup.sh`. Yedekleri sunucu dışında (ör. ayrı bir depolama alanında) da tutun; Neon gibi yönetilen veritabanlarında ayrıca sağlayıcının nokta-zamanlı geri yükleme özelliğini açın.

## Öğrenci uygulaması ve yönetim paneli

Tek uygulama, iki ayrı ekran grubu:
- **Öğrenci uygulaması:** `/giris`, `/kayit`, `/panel` ve diğer öğrenci sayfaları. Yönetici hesapları buradan giriş yapamaz.
- **Yönetim paneli:** `/admin/giris` üzerinden ayrı giriş; ayrı oturum çerezi (`asid`, 12 saat, `SameSite=Strict`). Sorular, toplu Excel/CSV aktarımı, sınav/ders/konu içerikleri, kaynaklar, kullanıcılar ve bildirimler buradan yönetilir. Öğrenci hesapları panele giremez; öğrenci uygulamasında panele bağlantı yoktur.
- İki taraf aynı veritabanını kullanır: panelden yüklenen içerik öğrencilere anında görünür.
- İsteğe bağlı: `APP_MODE=student` / `APP_MODE=admin` ile aynı kod iki ayrı adreste yayınlanabilir (öğrenci adresinde panel tamamen 404 olur). Varsayılan `all`: ikisi aynı adreste.
