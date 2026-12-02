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
- [ ] Aşama 6: admin içerik yönetimi / CSV aktarımı, güvenlik ve performans testleri

## Ortam değişkenleri (Aşama 5)
- `CRON_SECRET`: `POST /api/cron/notifications` (Bearer) — günde bir, akşam için `?evening=1`
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`: Web Push (`npx web-push generate-vapid-keys`)
- `PAYMENT_PROVIDER`: `mock` yalnızca geliştirmede çalışır (production'da ayrıca `ALLOW_MOCK_PAYMENTS=true` gerekir — sadece test sunucusu için). Gerçek sağlayıcı `src/lib/billing.ts` içindeki `PaymentProvider` arayüzüyle eklenir.
- `STORAGE_DIR`: yüklenen dosyalar (varsayılan `./storage`, public dışında)
- E2E: `ALLOW_MOCK_PAYMENTS=true npx next start -p 3100` ardından `npm run test:e2e`
