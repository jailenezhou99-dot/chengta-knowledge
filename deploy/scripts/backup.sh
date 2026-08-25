#!/bin/sh
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
DEPLOY_DIR=$(dirname "$SCRIPT_DIR")
ENV_FILE=${1:-"$DEPLOY_DIR/.env.production"}
BACKUP_DIR=${2:-"$DEPLOY_DIR/backups"}
STAMP=$(date -u +%Y%m%dT%H%M%SZ)

mkdir -p "$BACKUP_DIR"
docker compose --env-file "$ENV_FILE" -f "$DEPLOY_DIR/docker-compose.yml" exec -T postgres \
  sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' \
  > "$BACKUP_DIR/chengta-$STAMP.dump"

echo "Database backup created: $BACKUP_DIR/chengta-$STAMP.dump"
echo "Back up the Docker source-files volume separately before a release."
