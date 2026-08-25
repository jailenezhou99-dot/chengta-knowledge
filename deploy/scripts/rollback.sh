#!/bin/sh
set -eu

if [ "$#" -lt 2 ]; then
  echo "Usage: $0 <env-file> <previous-release-tag>" >&2
  exit 2
fi

ENV_FILE=$1
PREVIOUS_TAG=$2
SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
DEPLOY_DIR=$(dirname "$SCRIPT_DIR")

RELEASE_TAG="$PREVIOUS_TAG" docker compose --env-file "$ENV_FILE" \
  -f "$DEPLOY_DIR/docker-compose.yml" up -d --no-build api employee-web admin-web nginx

echo "Application images rolled back to $PREVIOUS_TAG. Database migrations were not reversed."
