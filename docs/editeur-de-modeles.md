# Éditeur de modèles de lettres

Un modèle = une feuille A4 + des **éléments libres** (rectangles, cercles, lignes, textes, images)
+ une **zone de texte** où s'écoule la lettre de l'utilisateur.

## Cycle de vie
`brouillon` (visible seulement dans l'admin) → `publié` (visible dans le catalogue, utilisable) → `dépublié` (retour au brouillon).
Les lettres déjà créées avec un modèle dépublié restent valides.
Publier exige au moins un champ de formulaire.

## Payant / gratuit
- `templates.is_premium` : le modèle est réservé aux abonnés (vérifié côté serveur à la génération IA **et** à l'enregistrement d'une lettre).
- `categories.default_premium` : une catégorie « payante par défaut » pré-coche Premium quand on crée un modèle.

## Le design (JSON, colonne `templates.design`)
Longueurs en **millimètres**, feuille 210 × 297. L'ordre de `elements` = ordre d'empilement.

```json
{
  "version": 1, "fontFamily": "sans",
  "page": { "background": "#ffffff", "margin": { "top": 56, "right": 22, "bottom": 22, "left": 22 } },
  "elements": [
    { "id": "a", "type": "rect", "x": 0, "y": 0, "w": 210, "h": 40, "fill": "#4f46e5", "repeat": "first" },
    { "id": "b", "type": "text", "x": 22, "y": 12, "w": 110, "h": 11, "text": "{{nom}}", "fontSize": 22, "bold": true, "color": "#ffffff" }
  ]
}
```

Types : `rect`, `ellipse` (coins totalement arrondis), `line` (rectangle fin, `h` = épaisseur), `text`, `image`.
`repeat` : `first` (1re page, en-tête) ou `all` (pied de page, bande latérale).
La marge haute ne vaut que pour la 1re page ; les suivantes démarrent à 22 mm maximum.

Jetons dans les textes : `{{nom}} {{profession}} {{adresse}} {{ville}} {{telephone}} {{email}} {{contacts}}`
(remplacés par ce que l'utilisateur a saisi dans le formulaire ; vides s'il n'a rien saisi).

## Sécurité
Le JSON vient du navigateur et finit dans du CSS pour DomPDF : `App\Services\Templates\DesignSanitizer`
le nettoie à chaque enregistrement (liste blanche de types, couleurs `#rrggbb`, nombres bornés, 60 éléments max,
images uniquement sous `template-assets/` en PNG/JPEG). `LetterViewModel` le nettoie une seconde fois avant le rendu.

## API (admin)
| Méthode | Route | Rôle |
|---|---|---|
| GET | `/api/admin/templates` | liste (brouillons compris), filtres `status`, `category`, `search` |
| GET | `/api/admin/templates/{slug}` | détail (design + champs) |
| POST | `/api/admin/templates` | crée **en brouillon** |
| PUT | `/api/admin/templates/{slug}/design` | enregistre le design (renvoie la version nettoyée) |
| POST | `/api/admin/templates/{slug}/publish` · `/unpublish` · `/duplicate` | cycle de vie |
| POST | `/api/admin/design-assets` | téléverse une image (PNG/JPEG, 2 Mo) → `{src, url}` |

## Côté interface
- `/admin/catalogue` → « Créer et ouvrir l'éditeur » ; colonne Statut, boutons Design / Dupliquer.
- `/admin/modeles/{slug}/editeur` : éditeur (glisser, poignées, aimantation, Ctrl+Z/Y, Ctrl+D, flèches, calques, modèles de départ).
- `DesignCanvas` dessine un design à n'importe quelle taille (unités `cqw`) : même composant pour l'éditeur, le catalogue et la fiche modèle.

## Limites connues
- Pas de rotation d'éléments (DomPDF ne la gère pas de façon fiable).
- Une ellipse non circulaire se dessine comme une « pilule » (même règle à l'écran et dans le PDF).
- Les PDF déjà générés sont régénérés automatiquement quand le design change (l'empreinte inclut le design).
