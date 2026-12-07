#!/usr/bin/env bash
set -euo pipefail

# ============================================================
# Deploy Keycloak + MinIO (+ Backoffice Angular opcional) em DEV
# Máquina alvo: 159.173.143.87 (NUNCA correr em PROD 165.227.173.57!)
# ============================================================

MODE="${1:-all}" # 'infra' (só Keycloak + MinIO) ou 'all' (Keycloak + MinIO + Frontend :4200)

echo "==> [1/3] Abrir portas na firewall (se ufw estiver ativo)..."
if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
  ufw allow 8085/tcp comment "Keycloak DEV"
  ufw allow 9000/tcp comment "MinIO S3 API DEV"
  ufw allow 9001/tcp comment "MinIO Console DEV"
  if [ "$MODE" = "all" ]; then
    ufw allow 4200/tcp comment "Backoffice Angular DEV"
  fi
fi

echo "==> [2/3] Preparar volume Keycloak (UID 1000) e subir containers Docker ($MODE)..."
docker volume create promo-scanner-backoffice_keycloak_data >/dev/null 2>&1 || true
docker run --rm -v promo-scanner-backoffice_keycloak_data:/h2 alpine chown -R 1000:1000 /h2
if [ "$MODE" = "infra" ]; then
  docker compose -f docker-compose.dev.yml up -d --build keycloak minio
else
  docker compose -f docker-compose.dev.yml up -d --build
fi

echo "==> [3/3] Estado dos containers:"
docker compose -f docker-compose.dev.yml ps

cat <<'EOF'

============================================================
Serviços DEV prontos:
  - Keycloak (Tema Promo-Scanner): http://159.173.143.87:8085
  - MinIO S3 API:                  http://159.173.143.87:9000
  - MinIO Consola Web:             http://159.173.143.87:9001
  - Backoffice Angular (se 'all'): http://159.173.143.87:4200

Variáveis de ambiente a configurar no container spring_pingodoce (DEV):
  MINIO_ENDPOINT=http://159.173.143.87:9000
  MINIO_ACCESS_KEY=minioadmin
  MINIO_SECRET_KEY=minioadmin123
  MINIO_BUCKET=promoscanner-drive
  KEYCLOAK_ISSUER_URI=http://159.173.143.87:8085/realms/promoscanner
  KEYCLOAK_JWKS_URI=http://159.173.143.87:8085/realms/promoscanner/protocol/openid-connect/certs
============================================================
EOF
