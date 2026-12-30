# Notifications internes et FAQ (modules 9 et 10)

## Notifications
Une notification appartient à **un** utilisateur (table `app_notifications`) : il la lit/supprime sans effet sur les autres.
Une diffusion admin crée une ligne par destinataire, reliées par le même `batch` (historique + taux de lecture).
Les nouveaux inscrits ne reçoivent pas les anciennes diffusions.

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/api/notifications?unread=1&per_page=20` | ma liste (+ `unreadCount`) |
| GET | `/api/notifications/unread-count` | pastille de la cloche |
| POST | `/api/notifications/{id}/read` · `/read-all` | marquer lue(s) |
| DELETE | `/api/notifications/{id}` | supprimer |
| POST | `/api/admin/notifications/broadcast` | diffuser : `audience` = all / premium / free |
| GET | `/api/admin/notifications/broadcasts` | 20 dernières diffusions |

Une notification d'un autre utilisateur répond **404** (on ne révèle pas son existence). Le `link` doit être un chemin
interne (`/app/...`) : toute URL externe est écartée par `NotificationService`.

Créées automatiquement (`NotificationService::notify`, qui n'interrompt jamais l'action d'origine en cas d'erreur) :
inscription, lettre enregistrée, paiement confirmé / refusé / remboursé, abonnement attribué par un admin,
première publication d'un modèle (diffusion à tous).

Frontend : `NotificationContext` (interrogation toutes les 60 s quand l'onglet est visible), cloche + panneau,
page `/app/notifications`, administration dans `/admin/contenus`.

## FAQ
Table `faqs` (catégorie, question, réponse, position, publiée). La migration insère 8 questions de départ.
Public : `GET /api/faqs` (publiées, dans l'ordre). Admin : `GET/POST /api/admin/faqs`, `PUT/DELETE /api/admin/faqs/{id}`,
`PUT /api/admin/faqs/reorder {ids:[…]}`. La page `/faq` a recherche et filtre par catégorie ; sans réseau, elle affiche
la FAQ intégrée (`src/data/faq.ts`).
