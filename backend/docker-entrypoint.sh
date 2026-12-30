#!/bin/sh
# Point d'entrée de l'image de production.
#  - conteneur "app" (RUN_MIGRATIONS=1) : attend MySQL, migre, met en cache la config, puis lance PHP-FPM ;
#  - conteneur "scheduler" : lance la commande reçue (php artisan schedule:work) sans migrer.
set -e
cd /var/www/html

mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs storage/fonts storage/app/public
chown -R www-data:www-data storage bootstrap/cache

if [ "${RUN_MIGRATIONS:-0}" = "1" ]; then
  echo "[lettreai] attente de MySQL ($DB_HOST)…"
  i=0
  until mysqladmin ping -h"$DB_HOST" -u"$DB_USERNAME" -p"$DB_PASSWORD" --silent 2>/dev/null; do
    i=$((i+1)); [ "$i" -gt 60 ] && { echo "MySQL injoignable"; exit 1; }
    sleep 2
  done
  echo "[lettreai] migrations…"
  php artisan migrate --force
  # Données de base (rôles, plans, catalogue) : idempotent, sans compte administrateur.
  php artisan db:seed --class='Database\Seeders\ProductionSeeder' --force
fi

# Caches de production (config/routes/vues) : à refaire à chaque démarrage car l'environnement peut changer.
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan event:cache

exec "$@"
