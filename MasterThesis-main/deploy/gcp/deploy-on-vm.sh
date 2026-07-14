#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

if [[ ! -f .env ]]; then
  echo "Missing .env — copy deploy/gcp/.env.production.example to .env and fill in tokens."
  exit 1
fi

if grep -qE '^STORYBLOK_TOKEN=(your_storyblok_token)?$' .env 2>/dev/null || ! grep -qE '^STORYBLOK_TOKEN=.+' .env; then
  echo "Update STORYBLOK_TOKEN in .env before deploying."
  exit 1
fi

if ! grep -qE '^VITE_STORYBLOK_DELIVERY_API_TOKEN=.+' .env; then
  echo "Missing VITE_STORYBLOK_DELIVERY_API_TOKEN in .env"
  echo "Direct API mode needs this token baked into the frontend at Docker BUILD time."
  echo "Set it to the same Storyblok access token, then rebuild blog-web."
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is not installed. Run deploy/gcp/startup.sh first (or install Docker manually)."
  exit 1
fi

echo "Building and starting Docker stack (sequential build for low RAM)..."
bash deploy/gcp/docker-up-prod.sh

echo ""
echo "Stack started. Check:"
echo "  bash deploy/gcp/healthcheck.sh"
echo "  curl -s http://127.0.0.1/health"
