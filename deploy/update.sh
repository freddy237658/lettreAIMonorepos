#!/usr/bin/env bash
# Met à jour la production : récupère le code, reconstruit, relance (migrations automatiques au démarrage).
# Usage (sur le VPS, depuis la racine du dépôt) :  ./deploy/update.sh [branche]
set -euo pipefail
cd "$(dirname "$0")/.."
BRANCH="${1:-main}"

git fetch origin
git checkout "$BRANCH"
git pull --ff-only origin "$BRANCH"

./deploy/backup.sh   # filet de sécurité avant toute migration

docker compose -f compose.prod.yaml --env-file deploy/.env up -d --build
docker image prune -f >/dev/null
docker compose -f compose.prod.yaml --env-file deploy/.env ps
echo "Déploiement terminé. Logs : docker compose -f compose.prod.yaml logs -f app"
