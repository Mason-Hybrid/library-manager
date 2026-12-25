#!/usr/bin/env bash
# Sao lưu cơ sở dữ liệu (NFR-RELI-01). Đặt lịch chạy 01:00 hằng ngày bằng cron:
#   0 1 * * * /duong-dan/thuvien-nhom8/scripts/backup.sh /mnt/nas/thuvien
# Ghi chú: báo cáo yêu cầu bản sao lưu được mã hóa và lưu trên thiết bị tách biệt;
# script này chỉ tạo bản dump nén, phần mã hóa và NAS do đơn vị vận hành cấu hình.
set -euo pipefail
DEST="${1:-./backups}"
mkdir -p "$DEST"
FILE="$DEST/thuvien_$(date +%Y%m%d_%H%M).dump"
docker compose exec -T db pg_dump -U "${DB_USER:-thuvien}" -Fc thuvien > "$FILE"
echo "Đã sao lưu: $FILE"
