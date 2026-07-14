#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-masterthesis}"
COMPOSE=(docker compose -p "$COMPOSE_PROJECT_NAME" -f docker-compose.yml -f docker-compose.prod.yml)
IMAGE="${COMPOSE_PROJECT_NAME}-blog-web"
SSG_DIST="${ROOT}/.cache/ssg-dist"
SSG_STAGING="${ROOT}/.cache/ssg-dist-staging"
BUILD_CONTAINER="${COMPOSE_PROJECT_NAME}-ssg-build"

log() {
  echo "[ssg-rebuild] $(date -u +"%H:%M:%S") $*"
}

remove_path() {
  local target="$1"
  if [[ ! -e "$target" ]]; then
    return 0
  fi
  if rm -rf "$target" 2>/dev/null; then
    return 0
  fi
  log "Clearing root-owned path via Docker: ${target}"
  local parent base
  parent="$(dirname "$target")"
  base="$(basename "$target")"
  docker run --rm -v "${parent}:/parent" alpine:3.20 sh -c "rm -rf /parent/${base}"
}

promote_staging_to_dist() {
  local staging="$1"
  local dist="$2"
  remove_path "$dist"
  if mv "$staging" "$dist" 2>/dev/null; then
    return 0
  fi
  log "Promoting staging → dist via Docker..."
  local cache_parent
  cache_parent="$(dirname "$dist")"
  docker run --rm -v "${cache_parent}:/cache" alpine:3.20 sh -c \
    "rm -rf /cache/ssg-dist && mv /cache/ssg-dist-staging /cache/ssg-dist"
}

cleanup_build_container() {
  docker rm -f "$BUILD_CONTAINER" 2>/dev/null || true
}

if [[ ! -f .env ]]; then
  log "ERROR: Missing .env in ${ROOT}"
  exit 1
fi

if ! grep -qE '^VITE_STORYBLOK_DELIVERY_API_TOKEN=.+' .env 2>/dev/null; then
  log "ERROR: VITE_STORYBLOK_DELIVERY_API_TOKEN must be set in .env"
  exit 1
fi

log "Project: ${COMPOSE_PROJECT_NAME}"
log "Storyblok version: ${VITE_STORYBLOK_VERSION:-published} (must match published content in CMS)"

log "Ensuring backends are up for multi-integration SSG build..."
if "${COMPOSE[@]}" up -d --wait redis api-gateway bff 2>/dev/null; then
  log "Backends healthy."
else
  log "Waiting for redis, api-gateway, bff (fallback without --wait)..."
  "${COMPOSE[@]}" up -d redis api-gateway bff
  sleep 15
fi

BUILD_NETWORK="${COMPOSE_PROJECT_NAME}_default"
log "Verifying api-gateway is reachable on compose network ${BUILD_NETWORK}..."
if ! docker run --rm --network "$BUILD_NETWORK" curlimages/curl:8.5.0 \
  -sf "http://api-gateway:3001/health" >/dev/null; then
  log "ERROR: api-gateway is not reachable at http://api-gateway:3001 on ${BUILD_NETWORK}."
  exit 1
fi
log "api-gateway reachable from compose network."

log "Running vite-ssg on compose network (all integrations)..."
remove_path "$SSG_STAGING"
mkdir -p "$SSG_STAGING"

cleanup_build_container
trap cleanup_build_container EXIT INT TERM

"${COMPOSE[@]}" --profile ssg-build build blog-web-ssg
"${COMPOSE[@]}" --profile ssg-build run --no-deps --name "$BUILD_CONTAINER" blog-web-ssg

log "Copying SSG dist from build container ${BUILD_CONTAINER}..."
if ! docker cp "${BUILD_CONTAINER}:/app/apps/blog-web/dist/." "$SSG_STAGING/"; then
  log "ERROR: docker cp failed"
  exit 1
fi

if [[ -z "$(ls -A "$SSG_STAGING" 2>/dev/null)" ]]; then
  log "ERROR: dist inside build container is empty (exit $(docker inspect --format '{{.State.ExitCode}}' "$BUILD_CONTAINER" 2>/dev/null || echo '?'))."
  log "Changes in build container (docker diff):"
  docker diff "$BUILD_CONTAINER" 2>/dev/null | head -40 || true
  exit 1
fi

cleanup_build_container
trap - EXIT INT TERM

verify_ssg_dist() {
  local dir="$1"
  if [[ ! -d "$dir" ]] || [[ -z "$(ls -A "$dir" 2>/dev/null)" ]]; then
    log "ERROR: SSG dist is empty at ${dir}"
    return 1
  fi

  local gateway_page=""
  while IFS= read -r candidate; do
    gateway_page="$candidate"
    break
  done < <(find "$dir" \( -path '*/ssg/gateway/blog.html' -o -path '*/ssg/gateway/blog/index.html' \) -print 2>/dev/null)

  if [[ -z "$gateway_page" ]]; then
    log "ERROR: Could not find /ssg/gateway/blog in dist. Top-level entries:"
    find "$dir" -maxdepth 4 -type f 2>/dev/null | head -20
    return 1
  fi

  if grep -q 'fetch failed' "$gateway_page"; then
    log "ERROR: ${gateway_page} still contains fetch errors."
    return 1
  fi
  if ! grep -q 'Welcome to my journey' "$gateway_page"; then
    log "ERROR: ${gateway_page} missing hero content."
    return 1
  fi
  log "SSG dist verified (${gateway_page} OK)."
}

verify_ssg_dist "$SSG_STAGING"
promote_staging_to_dist "$SSG_STAGING" "$SSG_DIST"

log "Packaging dist into nginx image ${IMAGE}..."
docker build \
  -f apps/blog-web/Dockerfile.runtime \
  -t "$IMAGE" \
  "$ROOT"

log "Recreating blog-web container..."
"${COMPOSE[@]}" up -d --no-deps --force-recreate --no-build blog-web

log "Done at $(date -u +"%Y-%m-%dT%H:%M:%SZ")"
