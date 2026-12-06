#!/usr/bin/env bash
set -Eeuo pipefail

REV="${1:?Usage: ./deploy-production.sh <tag-or-commit-sha>}"

REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="/srv/codesazan"
ENV_FILE="$APP_DIR/.env"
BACKUP_DIR="$APP_DIR/backups/deployments"

APP_DIRS=(backend worker notification-worker frontend)

if [[ ! "$REV" =~ ^v[0-9]+(\.[0-9]+){2,}([+-][A-Za-z0-9.-]+)?$ && ! "$REV" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Invalid release reference: $REV"
  exit 2
fi

for f in "$ENV_FILE" \
  "$APP_DIR/docker-compose.yml" \
  "$APP_DIR/docker-compose.production.yml"; do
  [[ -f "$f" ]] || { echo "Missing: $f"; exit 1; }
done

command -v rsync >/dev/null || {
  echo "rsync is required"
  exit 1
}

exec 9>"$APP_DIR/.deploy.lock"
flock -n 9 || { echo "Another deployment is running"; exit 1; }

COMPOSE=(
  docker compose
  --project-directory "$APP_DIR"
  --env-file "$ENV_FILE"
  -f "$APP_DIR/docker-compose.yml"
  -f "$APP_DIR/docker-compose.production.yml"
)

git -C "$REPO_DIR" fetch origin --tags --prune

git -C "$REPO_DIR" rev-parse \
  --verify "${REV}^{commit}" >/dev/null

STAGE="$(mktemp -d "$APP_DIR/.stage.XXXXXX")"

mkdir -p "$BACKUP_DIR"

BACKUP="$BACKUP_DIR/pre-${REV:0:12}-$(date +%Y%m%d-%H%M%S).tar.gz"

cleanup() {
  rm -rf "$STAGE"
}
trap cleanup EXIT

git -C "$REPO_DIR" archive "$REV" | tar -xf - -C "$STAGE"

for dir in "${APP_DIRS[@]}"; do
  [[ -d "$STAGE/$dir" ]] || {
    echo "Missing build context in release: $dir"
    exit 1
  }
  [[ -d "$APP_DIR/$dir" ]] || {
    echo "Missing production directory: $dir"
    exit 1
  }
done

# Back up application code only.
# Never overwrite .env, Compose, Nginx, SSL or persistent data.
tar -czf "$BACKUP" -C "$APP_DIR" "${APP_DIRS[@]}"

DEPLOY_STARTED=0

rollback() {
  local status=$?
  trap - ERR
  set +e

  if [[ "$DEPLOY_STARTED" == "1" ]]; then
    echo "Deployment failed. Restoring previous files..."

    for dir in "${APP_DIRS[@]}"; do
      rm -rf "$APP_DIR/$dir"
    done

    tar -xzf "$BACKUP" -C "$APP_DIR"

    "${COMPOSE[@]}" up -d --no-build --pull never

    echo "Rollback attempted."
    echo "Backup: $BACKUP"
  fi

  exit "$status"
}

trap rollback ERR

DEPLOY_STARTED=1

for dir in "${APP_DIRS[@]}"; do
  rsync -a --delete "$STAGE/$dir/" "$APP_DIR/$dir/"
done

# Validate production configuration before changing containers.
"${COMPOSE[@]}" config >/dev/null

echo "Deploying $REV"

"${COMPOSE[@]}" build --pull=false
"${COMPOSE[@]}" up -d --no-build --pull never

HEALTHY=0

for i in $(seq 1 30); do
  if "${COMPOSE[@]}" exec -T backend \
    wget -q -O - \
    http://127.0.0.1:4000/api/health >/dev/null 2>&1; then
    HEALTHY=1
    break
  fi

  sleep 5
done

if [[ "$HEALTHY" != "1" ]]; then
  echo "Health check failed"
fi
[[ "$HEALTHY" == "1" ]]

DEPLOY_STARTED=0
trap - ERR

echo "Deployment successful: $REV"
echo "Backup: $BACKUP"
