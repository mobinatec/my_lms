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
DOMAIN="forsat.mobinatec.ir"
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
docker inspect forsat-prod-web-1 >/dev/null
docker network inspect autoparts_proxy >/dev/null
if ! docker inspect --format='{{range $name, $value := .NetworkSettings.Networks}}{{println $name}}{{end}}' forsat-prod-web-1 | grep -qx autoparts_proxy; then
  echo "Forsat web container is not connected to autoparts_proxy." >&2
  exit 1
fi

install -d -m 750 "$BACKUP_DIR"
cp -a "$TARGET" "$BACKUP"

restore_base() {
  cat "$BACKUP" > "$TARGET"
  docker exec "$EDGE_CONTAINER" nginx -t
  docker exec "$EDGE_CONTAINER" nginx -s reload
}

# Apply the HTTP virtual host first so the ACME HTTP-01 challenge is reachable.
cat "$BASE_CONFIG" > "$TARGET"
if ! docker exec "$EDGE_CONTAINER" nginx -t; then
  restore_base
  exit 1
fi
docker exec "$EDGE_CONTAINER" nginx -s reload

HTTP_OK=0
for attempt in $(seq 1 12); do
  if curl --fail --silent --max-time 5 -H "Host: $DOMAIN" http://127.0.0.1/ >/dev/null; then
    HTTP_OK=1
    break
  fi
  sleep 5
done
if [[ "$HTTP_OK" != "1" ]]; then
  echo "Forsat HTTP virtual host did not become reachable." >&2
  exit 1
fi

CERT_DIR="/etc/letsencrypt/live/$DOMAIN"
if [[ ! -s "$CERT_DIR/fullchain.pem" || ! -s "$CERT_DIR/privkey.pem" ]]; then
  docker run --rm \
    -v /etc/letsencrypt:/etc/letsencrypt \
    -v /srv/codesazan/certbot/www:/var/www/certbot \
    certbot/certbot:latest certonly \
    --webroot -w /var/www/certbot \
    -d "$DOMAIN" \
    --non-interactive --agree-tos --register-unsafely-without-email \
    --keep-until-expiring
fi

test -s "$CERT_DIR/fullchain.pem"
test -s "$CERT_DIR/privkey.pem"

# Enable HTTPS only after a valid certificate is present.
cat "$BASE_CONFIG" > "$TARGET"
printf '\n' >> "$TARGET"
cat "$SSL_CONFIG" >> "$TARGET"
if ! docker exec "$EDGE_CONTAINER" nginx -t; then
  cat "$BASE_CONFIG" > "$TARGET"
  docker exec "$EDGE_CONTAINER" nginx -t
  docker exec "$EDGE_CONTAINER" nginx -s reload
  exit 1
fi
docker exec "$EDGE_CONTAINER" nginx -s reload

curl --fail --silent --show-error --max-time 20 \
  --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/" >/dev/null
curl --fail --silent --show-error --max-time 20 \
  --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/health" >/dev/null
curl --fail --silent --show-error --max-time 20 \
  --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/admin/" >/dev/null

# Renew certificates twice daily and reload the edge proxy after renewal.
install -d -m 755 /usr/local/sbin /etc/cron.d
cat > /usr/local/sbin/forsat-certbot-renew.sh <<'RENEW'
#!/usr/bin/env bash
set -Eeuo pipefail
docker run --rm \
  -v /etc/letsencrypt:/etc/letsencrypt \
  -v /srv/codesazan/certbot/www:/var/www/certbot \
  certbot/certbot:latest renew --webroot -w /var/www/certbot
docker exec codesazan-edge-1 nginx -s reload
RENEW
chmod 750 /usr/local/sbin/forsat-certbot-renew.sh
cat > /etc/cron.d/forsat-certbot-renew <<'CRON'
17 3,15 * * * root /usr/local/sbin/forsat-certbot-renew.sh >> /var/log/forsat-certbot-renew.log 2>&1
CRON
chmod 644 /etc/cron.d/forsat-certbot-renew

echo "Forsat HTTP and HTTPS ingress are healthy."
