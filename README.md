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
- [ ] Aşama 4: AI öğretmen (sunucu tarafı servis katmanı, kota ve maliyet kaydı)
- [ ] Aşama 5–6: kütüphane, pomodoro, bildirimler, abonelik, admin içerik yönetimi / CSV aktarımı
