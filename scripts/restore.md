# MongoDB Backup & Restore Guide

## Manual Backup

```bash
MONGODB_URI="mongodb://127.0.0.1:27017/MediCareDB" ./scripts/backup.sh
```

This writes a gzipped archive to `./backups/medicare-<UTC_TIMESTAMP>.archive.gz` and keeps only the latest 14 backups.

## Restoring a Backup

1. **Confirm the target database** before running `mongorestore` (`--drop` replaces existing collections).
2. **Restore from a gzip archive:**

```bash
mongorestore \
  --uri="mongodb://127.0.0.1:27017/MediCareDB" \
  --archive="./backups/medicare-YYYYMMDDTHHMMSSZ.archive.gz" \
  --gzip \
  --drop
```

3. **Verify the restore:**
   - Start the backend and check `GET /health` returns `"database": "Connected"`.
   - Confirm document counts in `users`, `doctors`, `patients`, and `appointments`.

## Automated Scheduling Options

### Option 1: Cron (Linux/macOS server)

Run daily at 02:00 UTC:

```cron
0 2 * * * MONGODB_URI="mongodb://127.0.0.1:27017/MediCareDB" BACKUP_DIR="/var/backups/medicare" /path/to/HMS/scripts/backup.sh >> /var/log/medicare-backup.log 2>&1
```

### Option 2: Docker Compose Backup Service

Add a sidecar service using the same network as `mongo` in `docker-compose.yml`:

```yaml
  mongo-backup:
    image: mongo:7
    depends_on:
      - mongo
    environment:
      MONGODB_URI: mongodb://mongo:27017/MediCareDB
    volumes:
      - ./scripts/backup.sh:/backup.sh:ro
      - ./backups:/backups
    entrypoint: ["/bin/sh", "-c", "while true; do /backup.sh; sleep 86400; done"]
```

### Option 3: GitHub Actions (scheduled)

Create `.github/workflows/backup.yml` using a `MONGODB_URI` repository secret and `schedule: - cron: "0 2 * * *"` that installs MongoDB Database Tools, runs `./scripts/backup.sh`, and uploads `./backups/*.archive.gz` as an encrypted artifact or pushes to S3/object storage.

## MongoDB Atlas Backups

If deploying with **MongoDB Atlas** instead of self-hosted MongoDB:

1. Open your Atlas cluster → **Backup** tab.
2. Enable **Cloud Backup** (continuous or scheduled snapshots, e.g., daily retained for 14 days).
3. Configure **Point-in-Time Restore** for production clusters handling live patient data.
4. Ensure backup encryption at rest is enabled and restrict snapshot restore permissions to admin roles.
