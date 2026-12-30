#!/usr/bin/env bash
# Sauvegarde : base MySQL (compressée) + fichiers envoyés (storage). Garde 14 jours.
# Planifier (cron du VPS) :  0 3 * * *  /opt/lettreai/deploy/backup.sh >> /var/log/lettreai-backup.log 2>&1
set -euo pipefail
cd "$(dirname "$0")/.."
DEST="${BACKUP_DIR:-./backups}"
STAMP="$(date +%Y%m%d-%H%M%S)"
COMPOSE="docker compose -f compose.prod.yaml --env-file deploy/.env"
mkdir -p "$DEST"

$COMPOSE exec -T mysql sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction --routines lettreai' | gzip > "$DEST/db-$STAMP.sql.gz"
$COMPOSE exec -T app tar czf - -C /var/www/html/storage app > "$DEST/files-$STAMP.tar.gz"

find "$DEST" -type f \( -name 'db-*.sql.gz' -o -name 'files-*.tar.gz' \) -mtime +14 -delete
echo "[$(date -Is)] sauvegarde OK : $DEST/db-$STAMP.sql.gz"
