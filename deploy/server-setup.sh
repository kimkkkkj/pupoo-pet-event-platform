#!/usr/bin/env bash
# Lightsail Ubuntu 24.04 새 서버에서 1회 실행: Docker 설치 + 스왑 4GB + 방화벽
#   sudo bash deploy/server-setup.sh
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "sudo 로 실행하세요: sudo bash deploy/server-setup.sh" >&2
  exit 1
fi

echo "== Docker 설치 =="
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi
TARGET_USER="${SUDO_USER:-ubuntu}"
usermod -aG docker "$TARGET_USER" || true
systemctl enable --now docker

echo "== 스왑 4GB (메모리 2GB 서버에서 빌드 중 백엔드가 강제 종료되지 않게) =="
if ! swapon --show | grep -q '/swapfile'; then
  fallocate -l 4G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  sysctl -w vm.swappiness=10
  grep -q 'vm.swappiness' /etc/sysctl.conf || echo 'vm.swappiness=10' >> /etc/sysctl.conf
fi

echo "== 방화벽: 22, 80, 443 만 허용 =="
if command -v ufw >/dev/null 2>&1; then
  ufw allow 22/tcp
  ufw allow 80/tcp
  ufw allow 443/tcp
  ufw allow 443/udp
  ufw --force enable
fi

echo
echo "완료. 다시 로그인한 뒤(docker 그룹 적용) deploy/README.md 의 5단계(환경 변수 채우기)부터 진행하세요."
