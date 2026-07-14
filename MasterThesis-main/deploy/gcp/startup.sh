#!/bin/bash

set -euo pipefail

readonly LOG_FILE="/var/log/masterthesis-startup.log"
readonly GRANT_SCRIPT="/usr/local/bin/masterthesis-grant-docker-access.sh"
readonly GRANT_SERVICE="masterthesis-docker-access.service"
readonly GRANT_TIMER="masterthesis-docker-access.timer"

log() {
  echo "[$(date -Is)] $*"
}

exec > >(tee -a "${LOG_FILE}") 2>&1

log "=== masterthesis startup script begin ==="

install_base_packages() {
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq
  apt-get install -y ca-certificates curl git gnupg
}

install_docker_engine() {
  if command -v docker >/dev/null 2>&1; then
    log "Docker already installed: $(docker --version)"
    return 0
  fi

  log "Installing Docker Engine..."
  install_base_packages

  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc

  local codename
  codename="$(. /etc/os-release && echo "${VERSION_CODENAME}")"

  echo \
    "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \
    ${codename} stable" > /etc/apt/sources.list.d/docker.list

  apt-get update -qq
  apt-get install -y \
    docker-ce \
    docker-ce-cli \
    containerd.io \
    docker-buildx-plugin \
    docker-compose-plugin

  log "Docker installed: $(docker --version)"
  log "Compose: $(docker compose version)"
}

ensure_docker_running() {
  systemctl enable docker
  systemctl start docker
  log "Docker service: $(systemctl is-active docker)"
}

install_grant_docker_access_helper() {
  log "Installing ${GRANT_SCRIPT}..."

  cat > "${GRANT_SCRIPT}" <<'EOF'
#!/bin/bash
set -euo pipefail

if ! getent group docker >/dev/null 2>&1; then
  exit 0
fi

getent passwd | awk -F: '$3 >= 1000 && $3 < 65534 { print $1 }' | while read -r username; do
  if id -nG "${username}" 2>/dev/null | grep -qw docker; then
    continue
  fi
  usermod -aG docker "${username}" 2>/dev/null || true
  logger -t masterthesis-docker "Added user '${username}' to docker group"
done
EOF

  chmod 755 "${GRANT_SCRIPT}"
}

install_grant_systemd_units() {
  log "Installing systemd timer for docker group grants..."

  cat > "/etc/systemd/system/${GRANT_SERVICE}" <<EOF
[Unit]
Description=Grant docker group to login users (Master Thesis)
After=network-online.target docker.service
Wants=network-online.target

[Service]
Type=oneshot
ExecStart=${GRANT_SCRIPT}
EOF

  cat > "/etc/systemd/system/${GRANT_TIMER}" <<EOF
[Unit]
Description=Retry docker group grants for OS Login users

[Timer]
OnBootSec=30sec
OnUnitActiveSec=2min
AccuracySec=30sec

[Install]
WantedBy=timers.target
EOF

  systemctl daemon-reload
  systemctl enable "${GRANT_TIMER}"
  systemctl start "${GRANT_TIMER}"
}

grant_docker_access_now() {
  log "Granting docker group to existing login users..."
  bash "${GRANT_SCRIPT}" || true
}

setup_swap() {
  if swapon --show 2>/dev/null | grep -q '/swapfile'; then
    log "Swap already enabled"
    return 0
  fi

  log "Creating 2G swap file (helps Docker builds on e2-micro)..."
  if fallocate -l 2G /swapfile 2>/dev/null; then
    :
  else
    dd if=/dev/zero of=/swapfile bs=1M count=2048 status=progress
  fi
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  if ! grep -q '^/swapfile ' /etc/fstab; then
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
  fi
  log "Swap enabled: $(swapon --show)"
}

verify_docker() {
  if docker info >/dev/null 2>&1; then
    log "Docker daemon OK"
  else
    log "WARNING: docker info failed — check journalctl -u docker"
    return 1
  fi
}

main() {
  install_docker_engine
  ensure_docker_running
  setup_swap
  install_grant_docker_access_helper
  install_grant_systemd_units
  grant_docker_access_now
  verify_docker

  log "=== masterthesis startup script complete ==="
  log "Open a NEW SSH session, then run: docker ps"
  log "If 'permission denied' on docker.sock, wait 2 min (timer) or stop/start VM from Console."
}

main "$@"
