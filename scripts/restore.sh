#!/usr/bin/env bash
# Yedekten geri yükleme. HEDEF VERİTABANINDAKİ MEVCUT VERİNİN ÜZERİNE YAZAR.
# Önce boş bir veritabanına yükleyip kontrol etmeniz önerilir.
# Kullanım:  DATABASE_URL=... scripts/restore.sh backups/sinavkoc-20261203T031500Z.dump
set -euo pipefail
: "${DATABASE_URL:?DATABASE_URL tanımlı değil}"
FILE="${1:?Yedek dosyası verin}"
[ -f "$FILE" ] || { echo "Dosya yok: $FILE"; exit 1; }
DB_URL="${DATABASE_URL%%\?schema=*}"
DB_URL="${DB_URL//[?&]schema=public/}"
if [ "${CONFIRM:-}" != "evet" ]; then
  echo "Bu işlem hedef veritabanındaki verinin üzerine yazar. Onaylamak için CONFIRM=evet ile tekrar çalıştırın."; exit 1
fi
pg_restore --clean --if-exists --no-owner --no-privileges --single-transaction --dbname="$DB_URL" "$FILE"
echo "Geri yükleme tamam: $FILE"
