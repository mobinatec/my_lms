#!/usr/bin/env bash
set -Eeuo pipefail

REV="${1:?Usage: bash deploy-edge-config.sh <commit-sha>}"
if [[ ! "$REV" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Invalid release reference: $REV" >&2
  exit 2
fi

REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_DIR="/srv/codesazan"
TARGET="$APP_DIR/deploy/nginx/default.conf"
EDGE_CONTAINER="codesazan-edge-1"
BACKUP_DIR="$APP_DIR/backups/edge"
STAGE="$(mktemp -d)"
BACKUP="$BACKUP_DIR/default.conf.$(date +%Y%m%d-%H%M%S).bak"

cleanup() { rm -rf "$STAGE"; }
trap cleanup EXIT

git -C "$REPO_DIR" fetch origin main
git -C "$REPO_DIR" cat-file -e "${REV}^{commit}"
git -C "$REPO_DIR" archive "$REV" deploy/nginx/default.conf deploy/nginx/forsat-ssl.conf | tar -xf - -C "$STAGE"

BASE_CONFIG="$STAGE/deploy/nginx/default.conf"
SSL_CONFIG="$STAGE/deploy/nginx/forsat-ssl.conf"
test -s "$BASE_CONFIG"
test -s "$SSL_CONFIG"
test -f "$TARGET"

docker inspect "$EDGE_CONTAINER" >/dev/null
docker network inspect autoparts_proxy >/dev/null
docker inspect forsat-prod-web-1 >/dev/null
docker inspect autoparts-frontend-1 >/dev/null
docker inspect codesazan-frontend-1 >/dev/null

# Give Codesazan's frontend a unique alias on the shared edge network.
# This prevents Docker's generic "frontend" alias from resolving to Auto Parts.
if ! docker inspect --format='{{range $name, $value := .NetworkSettings.Networks}}{{println $name}}{{end}}' codesazan-frontend-1 | grep -qx autoparts_proxy; then
  docker network connect --alias codesazan-frontend autoparts_proxy codesazan-frontend-1
fi
if ! docker inspect --format='{{json .NetworkSettings.Networks.autoparts_proxy.Aliases}}' codesazan-frontend-1 | grep -q '"codesazan-frontend"'; then
  echo "Codesazan frontend is missing its unique autoparts_proxy alias." >&2
  exit 1
fi
docker exec "$EDGE_CONTAINER" wget -T 10 -qO- http://codesazan-frontend/ > "$STAGE/codesazan-index.html"
if ! grep -Eq 'مبینافناوران|کدسازان' "$STAGE/codesazan-index.html" || grep -Fq 'قطعه‌یار' "$STAGE/codesazan-index.html"; then
  echo "Unique Codesazan frontend alias does not return the Codesazan application." >&2
  exit 1
fi
if ! docker inspect --format='{{range $name, $value := .NetworkSettings.Networks}}{{println $name}}{{end}}' forsat-prod-web-1 | grep -qx autoparts_proxy; then
  echo "Forsat web container is not connected to autoparts_proxy." >&2
  exit 1
fi
if ! docker inspect --format='{{range $name, $value := .NetworkSettings.Networks}}{{println $name}}{{end}}' autoparts-frontend-1 | grep -qx autoparts_proxy; then
  echo "Auto Parts frontend is not connected to autoparts_proxy." >&2
  exit 1
fi

install -d -m 750 "$BACKUP_DIR"
cp -a "$TARGET" "$BACKUP"

restore_backup() {
  cat "$BACKUP" > "$TARGET"
  docker exec "$EDGE_CONTAINER" nginx -t
  docker exec "$EDGE_CONTAINER" nginx -s reload
}

# Apply HTTP virtual hosts first; ACME challenges remain reachable on all domains.
cat "$BASE_CONFIG" > "$TARGET"
if ! docker exec "$EDGE_CONTAINER" nginx -t; then
  restore_backup
  exit 1
fi
docker exec "$EDGE_CONTAINER" nginx -s reload

# Preserve existing certificates. Issue only a missing certificate, without touching
# certificates belonging to other domains.
for DOMAIN in mobinatec.ir parts.mobinatec.ir forsat.mobinatec.ir; do
  CERT_DIR="/etc/letsencrypt/live/$DOMAIN"
  if ! docker exec "$EDGE_CONTAINER" sh -c 'test -s "$1/fullchain.pem" && test -s "$1/privkey.pem"' sh "$CERT_DIR"; then
    CERT_ARGS=(-d "$DOMAIN")
    if [[ "$DOMAIN" == "mobinatec.ir" ]]; then
      CERT_ARGS+=(-d www.mobinatec.ir)
    fi
    docker run --pull=never --rm \
      -v /etc/letsencrypt:/etc/letsencrypt \
      -v /srv/codesazan/certbot/www:/var/www/certbot \
      certbot/certbot:latest certonly \
      --webroot -w /var/www/certbot \
      "${CERT_ARGS[@]}" \
      --non-interactive --agree-tos --register-unsafely-without-email \
      --keep-until-expiring
  fi

  if ! docker exec "$EDGE_CONTAINER" sh -c 'test -s "$1/fullchain.pem" && test -s "$1/privkey.pem"' sh "$CERT_DIR"; then
    echo "Required certificate is still missing for $DOMAIN." >&2
    restore_backup
    exit 1
  fi
done

# Enable all three HTTPS virtual hosts only after every certificate is present.
cat "$BASE_CONFIG" > "$TARGET"
printf '\n' >> "$TARGET"
cat "$SSL_CONFIG" >> "$TARGET"
if ! docker exec "$EDGE_CONTAINER" nginx -t; then
  restore_backup
  exit 1
fi
docker exec "$EDGE_CONTAINER" nginx -s reload

# Verify each SNI receives its own trusted certificate and the expected upstream responds.
for DOMAIN in mobinatec.ir www.mobinatec.ir parts.mobinatec.ir forsat.mobinatec.ir; do
  curl --fail --silent --show-error --max-time 20 \
    --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/" >/dev/null
  echo "HTTPS $DOMAIN: OK"
done
curl --fail --silent --show-error --max-time 20 \
  --resolve forsat.mobinatec.ir:443:127.0.0.1 https://forsat.mobinatec.ir/health >/dev/null
echo "HTTPS Forsat API health: OK"

# Renew certificates twice daily and reload only after Certbot finishes.
DOCKER_BIN="$(command -v docker)"
RENEW_SCRIPT="$HOME/.local/bin/forsat-certbot-renew.sh"
install -d -m 700 "$HOME/.local/bin"
cat > "$RENEW_SCRIPT" <<RENEW
#!/usr/bin/env bash
set -Eeuo pipefail
"$DOCKER_BIN" run --pull=never --rm \
  -v /etc/letsencrypt:/etc/letsencrypt \
  -v /srv/codesazan/certbot/www:/var/www/certbot \
  certbot/certbot:latest renew --webroot -w /var/www/certbot
"$DOCKER_BIN" exec codesazan-edge-1 nginx -s reload
RENEW
chmod 700 "$RENEW_SCRIPT"

if command -v crontab >/dev/null 2>&1; then
  (crontab -l 2>/dev/null | grep -v 'forsat-certbot-renew.sh' || true
   printf '17 3,15 * * * %s >> %s 2>&1\n' "$RENEW_SCRIPT" "$HOME/forsat-certbot-renew.log") | crontab -
else
  echo "WARNING: crontab is unavailable; certificate renewal must be scheduled separately." >&2
fi

echo "Codesazan, Auto Parts and Forsat HTTPS virtual hosts are healthy."
