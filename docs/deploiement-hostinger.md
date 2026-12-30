# Mise en production — VPS Hostinger + sous-domaine

Architecture (un seul sous-domaine, par exemple `app.tondomaine.com`) :

```
Internet ─► Caddy (HTTPS auto, 80/443) ─► web (Nginx : site React + /api) ─► app (PHP-FPM Laravel) ─► mysql
                                                                              scheduler (tâches planifiées)
```
Le site et l'API sont sur le même domaine : pas de CORS à configurer. Seuls les ports 80 et 443 sont ouverts ;
MySQL n'est pas accessible depuis Internet.

## 1. DNS (hPanel → Domaines → DNS / Zone DNS)
Ajouter un enregistrement **A** : nom `app` (ou le sous-domaine voulu) → **adresse IP du VPS** (hPanel → VPS → Aperçu).
Vérifier la propagation (quelques minutes) : `nslookup app.tondomaine.com` doit renvoyer l'IP du VPS.
Si le domaine est chez un autre registrar, faire le même enregistrement A chez lui.

## 2. Préparer le VPS (Ubuntu 22.04/24.04, connexion SSH)
```bash
ssh root@IP_DU_VPS
apt update && apt -y upgrade
adduser deploy && usermod -aG sudo deploy             # utilisateur normal
rsync --archive --chown=deploy:deploy ~/.ssh /home/deploy   # réutilise votre clé SSH
# Pare-feu : SSH + web uniquement
ufw allow OpenSSH && ufw allow 80/tcp && ufw allow 443/tcp && ufw --force enable
apt -y install fail2ban git
# Docker (dépôt officiel)
curl -fsSL https://get.docker.com | sh && usermod -aG docker deploy
```
Reconnectez-vous ensuite avec `ssh deploy@IP_DU_VPS`. (Optionnel mais conseillé : désactiver la connexion SSH par mot de passe.)
Si le VPS Hostinger est livré avec le modèle « Ubuntu + Docker », sautez l'installation de Docker.
**Important** : rien d'autre ne doit utiliser les ports 80/443 (Apache, Nginx système…).

## 3. Récupérer le code
```bash
sudo mkdir -p /opt/lettreai && sudo chown deploy:deploy /opt/lettreai
git clone https://github.com/freddy237658/lettreAIMonorepos.git /opt/lettreai
cd /opt/lettreai && git checkout main
```
Dépôt privé : créez une « deploy key » (Settings → Deploy keys) ou utilisez un jeton d'accès personnel en lecture seule.

## 4. Configurer
```bash
cp deploy/.env.example deploy/.env
cp deploy/backend.env.example deploy/backend.env
nano deploy/.env          # APP_DOMAIN, DB_PASSWORD, DB_ROOT_PASSWORD  (openssl rand -base64 24)
nano deploy/backend.env   # APP_URL, APP_KEY, DB_PASSWORD (identique), MAIL_*, clés IA…
echo "base64:$(openssl rand -base64 32)"   # → à coller dans APP_KEY
chmod 600 deploy/.env deploy/backend.env
```
Ne commitez jamais ces deux fichiers (ils sont dans `.gitignore`). **Ne changez plus APP_KEY** après la mise en service.
E-mails : créez une boîte `no-reply@tondomaine.com` dans hPanel → Emails, puis renseignez `MAIL_USERNAME` / `MAIL_PASSWORD`.

## 5. Lancer
```bash
docker compose -f compose.prod.yaml --env-file deploy/.env up -d --build
docker compose -f compose.prod.yaml --env-file deploy/.env logs -f app    # attendre « migrations… » puis la fin
```
Le premier démarrage construit les images (5 à 10 minutes), crée les tables et insère rôles, plans et les 17 modèles de base.
Caddy obtient le certificat HTTPS dès que le DNS pointe vers le VPS.

## 6. Créer VOTRE compte administrateur
Le compte de test `admin@lettreai.test` n'existe volontairement pas en production.
```bash
docker compose -f compose.prod.yaml --env-file deploy/.env exec app \
  php artisan app:create-admin vous@tondomaine.com --first-name=Freddy --name=Votre-nom
# (le mot de passe, 12 caractères minimum, est demandé en saisie masquée)
```
Connexion : `https://app.tondomaine.com/admin/connexion`.

## 7. Vérifier
- `https://app.tondomaine.com` affiche le site (cadenas HTTPS) ; `https://app.tondomaine.com/up` répond 200.
- Inscription d'un compte test, réception de l'e-mail de réinitialisation du mot de passe.
- Génération d'une lettre (clé IA valide) puis téléchargement du PDF.
- Admin : créer/publier un modèle avec une image (vérifie les fichiers envoyés).
- `docker compose -f compose.prod.yaml ps` : tous les services « running/healthy ».

## 8. Sauvegardes (à faire le jour même)
```bash
./deploy/backup.sh                       # test manuel → dossier backups/
crontab -e   →   0 3 * * * /opt/lettreai/deploy/backup.sh >> /var/log/lettreai-backup.log 2>&1
```
Chaque sauvegarde contient la base (`db-*.sql.gz`) et les fichiers envoyés (`files-*.tar.gz`), conservées 14 jours.
**Copiez-les hors du VPS** (rclone, rsync, ou la sauvegarde/snapshot Hostinger). Restauration de la base :
```bash
gunzip -c backups/db-XXXX.sql.gz | docker compose -f compose.prod.yaml --env-file deploy/.env exec -T mysql \
  sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" lettreai'
```

## 9. Mises à jour
Sur votre PC : fusionner dans `main` et pousser. Sur le VPS :
```bash
cd /opt/lettreai && ./deploy/update.sh        # sauvegarde, git pull, reconstruction, migrations automatiques
```
Retour arrière : `git checkout <commit précédent>` puis `docker compose … up -d --build` (restaurer la base si une migration l'a modifiée).

## 10. Dépannage
| Symptôme | Piste |
|---|---|
| Pas de HTTPS / erreur de certificat | `docker compose … logs caddy` ; le DNS ne pointe pas encore vers le VPS, ou 80/443 bloqués |
| 502 Bad Gateway | `docker compose … logs app` : erreur de config (`APP_KEY` vide, mot de passe MySQL différent) |
| Erreur 500 | `docker compose … logs app` (les logs Laravel sortent sur stderr) |
| Modifier `backend.env` | `docker compose … up -d` (recrée les conteneurs ; les caches sont refaits au démarrage) |
| Images de modèles absentes | `docker compose … logs web` ; volume `storage` monté ? |

## 11. Limites connues à traiter avant l'ouverture au public
- **Paiements** : seuls les adaptateurs de simulation existent (aucun vrai argent). Orange Money / MTN MoMo / carte / PayPal restent à brancher ; d'ici là, ne présentez pas l'abonnement comme payant.
- Clés IA : les offres gratuites ont des quotas ; surveiller dans Admin → Supervision IA.
- Un seul serveur, sans redondance : les sauvegardes hors-site sont indispensables.
- Les modèles dessinés dans votre environnement local ne sont pas transférés : en production, seuls les 17 modèles de base existent ; recréez/publiez vos modèles avec l'éditeur.
