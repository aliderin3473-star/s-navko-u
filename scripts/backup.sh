#!/usr/bin/env bash
# Veritabanı yedeği: sıkıştırılmış pg_dump (custom format) + eski yedeklerin otomatik silinmesi.
# Kullanım:  DATABASE_URL=... BACKUP_DIR=/var/backups/sinavkoc KEEP_DAYS=14 scripts/backup.sh
# Zamanlama (her gece 03:15):  15 3 * * * cd /app && scripts/backup.sh >> /var/log/sinavkoc-backup.log 2>&1
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL tanımlı değil}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"
DB_URL="${DATABASE_URL%%\?schema=*}"   # Prisma'ya özgü ?schema= parametresini pg_dump anlamaz
DB_URL="${DB_URL//[?&]schema=public/}"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"   # yedek kişisel veri içerir: yalnızca sahibi okuyabilir
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
FILE="$BACKUP_DIR/sinavkoc-$STAMP.dump"
TMP="$FILE.part"

pg_dump --format=custom --compress=9 --no-owner --no-privileges --dbname="$DB_URL" --file="$TMP"
pg_restore --list "$TMP" > /dev/null    # dosyanın okunabilir olduğunu doğrula
mv "$TMP" "$FILE"
chmod 600 "$FILE"

find "$BACKUP_DIR" -maxdepth 1 -name 'sinavkoc-*.dump' -type f -mtime +"$KEEP_DAYS" -print -delete | sed 's/^/silindi: /'
echo "$(date -u +%FT%TZ) yedek tamam: $FILE ($(du -h "$FILE" | cut -f1))"
