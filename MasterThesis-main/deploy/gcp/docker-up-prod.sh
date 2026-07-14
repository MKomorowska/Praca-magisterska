#!/usr/bin/env bash
set -euo pipefail

compose() {
  docker compose -f docker-compose.yml -f docker-compose.prod.yml "$@"
}

echo "Building backend services one at a time (reduces RAM pressure on e2-micro)..."
export COMPOSE_PARALLEL_LIMIT=1
export DOCKER_BUILDKIT=1

for service in api-gateway bff; do
  echo "=== Building ${service} ==="
  compose build --progress=plain "${service}"
done

echo "Starting backends (blog-web is built after they are healthy)..."
compose up -d redis api-gateway bff

echo "Building blog-web with full multi-integration SSG..."
bash deploy/gcp/rebuild-ssg.sh

echo "Starting remaining services..."
compose up -d
