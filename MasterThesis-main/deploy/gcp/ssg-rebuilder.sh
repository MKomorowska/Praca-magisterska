#!/bin/sh

ROOT="${ROOT:-/workspace}"
cd "$ROOT" || exit 1

REDIS_URL="${REDIS_URL:-redis://redis:6379}"
DEBOUNCE_SECONDS="${SSG_REBUILD_DEBOUNCE_SECONDS:-10}"
QUEUE_KEY="${SSG_REBUILD_QUEUE_KEY:-ssg:rebuild}"
COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-masterthesis}"

log() {
  echo "[ssg-rebuilder] $(date -u +"%H:%M:%S") $*"
}

install_tools() {
  if command -v redis-cli >/dev/null 2>&1 && command -v bash >/dev/null 2>&1; then
    return 0
  fi
  log "Installing redis-cli and bash..."
  apk add --no-cache redis bash >/dev/null
}

drain_queue() {
  while true; do
    len="$(redis-cli -u "$REDIS_URL" LLEN "$QUEUE_KEY" 2>/dev/null || echo 0)"
    if [ "$len" = "0" ] || [ -z "$len" ]; then
      break
    fi
    redis-cli -u "$REDIS_URL" LPOP "$QUEUE_KEY" >/dev/null 2>&1 || true
  done
}

install_tools

log "Listening on ${REDIS_URL} queue=${QUEUE_KEY} debounce=${DEBOUNCE_SECONDS}s project=${COMPOSE_PROJECT_NAME}"

while true; do
  if ! redis-cli -u "$REDIS_URL" BLPOP "$QUEUE_KEY" 0 >/dev/null 2>&1; then
    log "Redis BLPOP failed — retrying in 5s"
    sleep 5
    continue
  fi

  log "Job received — debouncing ${DEBOUNCE_SECONDS}s..."
  sleep "$DEBOUNCE_SECONDS"

  log "Debounce done — draining queue..."
  drain_queue

  log "Starting SSG rebuild (compose project: ${COMPOSE_PROJECT_NAME})..."
  if COMPOSE_PROJECT_NAME="$COMPOSE_PROJECT_NAME" bash "$ROOT/deploy/gcp/rebuild-ssg.sh"; then
    log "Rebuild succeeded."
  else
    log "Rebuild FAILED (exit $?) — will retry on next webhook."
  fi
done
