#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

read_env() {
  local key="$1"
  if [[ -f .env ]]; then
    grep -E "^${key}=" .env 2>/dev/null | head -1 | cut -d= -f2- | tr -d '"' | tr -d "'" || true
  fi
}

normalize_base_url() {
  local raw="${1:-}"
  raw="${raw%/}"
  if [[ -z "$raw" ]]; then
    echo "http://127.0.0.1"
    return
  fi
  if [[ "$raw" =~ ^https?:// ]]; then
    echo "$raw"
  else
    echo "http://${raw}"
  fi
}

HOST_INPUT="${1:-${DEPLOY_HOST:-$(read_env DEPLOY_HOST)}}"
if [[ -z "$HOST_INPUT" ]]; then
  SITE_DOMAIN="$(read_env SITE_DOMAIN)"
  if [[ -n "$SITE_DOMAIN" ]]; then
    HOST_INPUT="$SITE_DOMAIN"
  fi
fi

BASE_URL="$(normalize_base_url "$HOST_INPUT")"

log() {
  echo "[healthcheck] $*"
}

check_url() {
  local name="$1"
  local path="$2"
  local url="${BASE_URL}${path}"
  local body_file code body

  body_file="$(mktemp)"
  log "GET ${url}"

  code="$(curl -sS --connect-timeout 10 --max-time 30 -w '%{http_code}' -o "$body_file" "$url")" || {
    rm -f "$body_file"
    echo "[healthcheck] FAIL ${name} — request failed (${url})" >&2
    return 1
  }

  body="$(cat "$body_file")"
  rm -f "$body_file"
  echo "$body"

  if [[ "$code" -lt 200 || "$code" -ge 300 ]]; then
    echo "[healthcheck] FAIL ${name} — HTTP ${code} (${url})" >&2
    return 1
  fi

  if command -v jq >/dev/null 2>&1; then
    local status
    status="$(echo "$body" | jq -r '.status // empty' 2>/dev/null || true)"
    if [[ "$status" == "ok" ]]; then
      log "OK ${name} (HTTP ${code}, status=ok)"
    else
      log "WARN ${name} (HTTP ${code}) — expected JSON status ok"
    fi
  else
    log "OK ${name} (HTTP ${code})"
  fi

  echo ""
}

log "Base URL: ${BASE_URL}"
echo ""

failed=0
check_url "blog-web" "/health" || failed=1
check_url "bff" "/api-bff/health" || failed=1
check_url "api-gateway" "/api-gateway/health" || failed=1

if [[ "$failed" -ne 0 ]]; then
  log "One or more checks failed."
  exit 1
fi

log "All checks passed."
