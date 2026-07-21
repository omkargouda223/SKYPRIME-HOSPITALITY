#!/bin/bash
# ============================================================
# Skyprime Hospitality — PostgreSQL Backup Script
# Dumps the database, compresses with gzip, uploads to
# Google Drive via rclone, and prunes backups older than 30 days.
#
# Crontab (daily at 2:00 AM):
#   0 2 * * * /home/skyprime/airport-wow/scripts/backup.sh
# ============================================================

set -euo pipefail

# ── Configuration ─────────────────────────────────────────────
DB_NAME="skyprime_db"
DB_USER="skyprime"
BACKUP_DIR="/home/skyprime/backups/postgres"
LOG_FILE="/home/skyprime/backups/backup.log"
RCLONE_REMOTE="gdrive:skyprime-backups/postgres"
RETENTION_DAYS=30

# ── Derived variables ─────────────────────────────────────────
TIMESTAMP=$(date +"%Y-%m-%d_%H-%M-%S")
BACKUP_FILE="${BACKUP_DIR}/skyprime_db_${TIMESTAMP}.sql.gz"

# ── Helper: log with timestamp ────────────────────────────────
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

# ── Ensure backup directory exists ────────────────────────────
mkdir -p "$BACKUP_DIR"

# ── Start backup ──────────────────────────────────────────────
log "═══════════════════════════════════════════════════"
log "Starting PostgreSQL backup for database: ${DB_NAME}"

# Dump and compress
if pg_dump -U "$DB_USER" "$DB_NAME" | gzip > "$BACKUP_FILE"; then
    FILESIZE=$(du -h "$BACKUP_FILE" | cut -f1)
    log "✓ Backup created successfully: ${BACKUP_FILE} (${FILESIZE})"
else
    log "✗ ERROR: pg_dump failed for database ${DB_NAME}"
    exit 1
fi

# ── Upload to Google Drive via rclone ─────────────────────────
log "Uploading backup to Google Drive..."
if rclone copy "$BACKUP_FILE" "$RCLONE_REMOTE" --log-level INFO; then
    log "✓ Upload to Google Drive completed"
else
    log "⚠ WARNING: rclone upload failed — local backup retained"
fi

# ── Prune old local backups ───────────────────────────────────
log "Pruning local backups older than ${RETENTION_DAYS} days..."
DELETED_COUNT=$(find "$BACKUP_DIR" -name "*.sql.gz" -type f -mtime +${RETENTION_DAYS} -print -delete | wc -l)
log "✓ Deleted ${DELETED_COUNT} old backup(s)"

# ── Done ──────────────────────────────────────────────────────
log "Backup process completed successfully"
log "═══════════════════════════════════════════════════"
