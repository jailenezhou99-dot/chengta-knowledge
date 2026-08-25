#!/bin/sh
set -eu

if [ "$#" -lt 2 ] || [ "${RESTORE_CONFIRM:-}" != "restore-chengta" ]; then
  echo "Usage: RESTORE_CONFIRM=restore-chengta $0 <env-file> <backup.dump>" >&2
  exit 2
fi

ENV_FILE=$1
BACKUP_FILE=$2
SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
DEPLOY_DIR=$(dirname "$SCRIPT_DIR")

test -f "$BACKUP_FILE"
docker compose --env-file "$ENV_FILE" -f "$DEPLOY_DIR/docker-compose.yml" exec -T postgres \
  sh -c 'pg_restore --clean --if-exists --no-owner -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
  < "$BACKUP_FILE"

echo "Database restore completed. Run smoke-test.sh before reopening traffic."
