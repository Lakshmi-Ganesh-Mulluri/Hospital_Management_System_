#!/usr/bin/env bash
set -euo pipefail

# Timestamped gzip MongoDB backup script; retains the last 14 backups.
# Usage: MONGODB_URI="mongodb://127.0.0.1:27017/MediCareDB" ./scripts/backup.sh

MONGODB_URI="${MONGODB_URI:-mongodb://127.0.0.1:27017/MediCareDB}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_COUNT="${RETENTION_COUNT:-14}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
ARCHIVE_PATH="${BACKUP_DIR}/medicare-${TIMESTAMP}.archive.gz"

mkdir -p "${BACKUP_DIR}"

echo "Creating MongoDB backup at ${ARCHIVE_PATH}..."
mongodump --uri="${MONGODB_URI}" --archive="${ARCHIVE_PATH}" --gzip

echo "Pruning backups older than the latest ${RETENTION_COUNT}..."
ls -1t "${BACKUP_DIR}"/medicare-*.archive.gz 2>/dev/null | tail -n +"$((RETENTION_COUNT + 1))" | xargs -r rm -f

echo "Backup completed successfully: ${ARCHIVE_PATH}"
