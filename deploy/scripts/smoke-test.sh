#!/bin/sh
set -eu

BASE_URL=${1:-http://kb.localhost:8080}
ADMIN_URL=${2:-http://admin-kb.localhost:8080}

curl --fail --silent --show-error "$BASE_URL/health" | grep "employee-web:ok" >/dev/null
curl --fail --silent --show-error "$ADMIN_URL/health" | grep "admin-web:ok" >/dev/null
curl --fail --silent --show-error "$BASE_URL/api/health" | grep '"status":"ok"' >/dev/null

echo "Smoke test passed for employee web, admin web, and API."
