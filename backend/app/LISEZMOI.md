# Ajouts backend nécessaires au frontend complet

Copiez ces fichiers dans votre dossier `backend/` (mêmes chemins) — les 5 premiers REMPLACENT des fichiers existants.

| Fichier | Pourquoi |
|---|---|
| `app/Http/Resources/UserResource.php` | ajoute `photoUrl`, `signatureUrl` et `preferences` (profil + paramètres) |
| `app/Http/Resources/TemplateFieldResource.php` | ajoute l'`id` du champ (nécessaire à l'admin) |
| `app/Http/Requests/Admin/StoreTemplateRequest.php` | la catégorie est désignée par son slug (`category`) |
| `app/Http/Requests/Admin/UpdateTemplateRequest.php` | idem + `is_active` |
| `app/Http/Controllers/Api/Admin/TemplateController.php` | utilise le slug de catégorie |
| `app/Http/Controllers/Api/PasswordController.php` | NOUVEAU : changement de mot de passe |
| `app/Console/Commands/SimulatePayment.php` | NOUVEAU : simule la confirmation d'un paiement (dev) |
| `database/seeders/CatalogSeeder.php` | NOUVEAU : importe les 5 catégories et 17 modèles du prototype |

## 1. Route à ajouter dans `routes/api.php`

Dans le groupe `Route::middleware('auth:sanctum')->group(...)`, à côté des autres routes `/user/...` :

```php
use App\Http\Controllers\Api\PasswordController;

Route::put('/user/password', [PasswordController::class, 'update']);
```

## 2. Commandes PowerShell

```powershell
docker compose exec app composer dump-autoload
docker compose exec app php artisan route:clear
docker compose exec app php artisan config:clear
docker compose exec app php artisan db:seed --class=CatalogSeeder
docker compose exec app php artisan storage:link
```

`db:seed --class=CatalogSeeder` peut être relancé sans danger (pas de doublons).

## 3. Variables `.env` du backend (si ce n'est pas déjà fait)

```
FRONTEND_URL=http://localhost:5173
PAYMENTS_SANDBOX=true
PAYMENTS_SANDBOX_SECRET=lettreai-sandbox-secret
```
Pensez aussi à autoriser `http://localhost:5173` dans `config/cors.php`.

## 4. Tester un paiement (mode simulation)

1. Sur le site : Tarifs → Choisir Premium → Carte bancaire → Payer.
2. La fenêtre affiche une référence `LAI-XXXXXXXX`. Dans PowerShell :
```powershell
docker compose exec app php artisan payments:simulate LAI-XXXXXXXX
```
(ajoutez `--fail` pour simuler un échec). Dans les 3 secondes, la fenêtre passe à « Paiement confirmé » et votre plan devient Premium.
