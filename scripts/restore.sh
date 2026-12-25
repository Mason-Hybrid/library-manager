#!/usr/bin/env bash
# Phục hồi từ một bản sao lưu: ./scripts/restore.sh backups/thuvien_YYYYMMDD_HHMM.dump
set -euo pipefail
FILE="$1"
docker compose exec -T db pg_restore -U "${DB_USER:-thuvien}" -d thuvien --clean --if-exists < "$FILE"
echo "Đã phục hồi từ $FILE"
