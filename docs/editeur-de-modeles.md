# Éditeur de modèles de lettres

Un modèle = une feuille A4 + des **éléments libres** (rectangles, cercles, lignes, textes, images, formes, icônes, photo de profil, signature)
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

Types : `rect`, `ellipse` (coins totalement arrondis), `line` (rectangle fin, `h` = épaisseur), `text`, `image`,
`shape` / `icon` (glyphe SVG du catalogue + `fill`, `flipX`, `flipY`), `photo` (photo de profil de l'utilisateur,
`mask` circle|rounded|square, `radius`, `stroke`, `strokeWidth`), `signature` (signature de l'utilisateur, ajustée sans déformation).
Tout élément accepte `hidden` (masqué à l'écran ET dans le PDF) et `locked` (verrouillé dans l'éditeur seulement).
`repeat` : `first` (1re page, en-tête) ou `all` (pied de page, bande latérale).
La marge haute ne vaut que pour la 1re page ; les suivantes démarrent à 22 mm maximum.

Jetons dans les textes : `{{nom}} {{profession}} {{adresse}} {{ville}} {{telephone}} {{email}} {{contacts}}`
(remplacés par ce que l'utilisateur a saisi dans le formulaire ; vides s'il n'a rien saisi).

## Polices (catalogue de 18 polices OFL)
Chaque texte a un `fontFamily` : `inherit`, `sans`, `serif` ou une **clé du catalogue** (`lora`, `montserrat`, `greatvibes`…).
Le design a aussi `bodyFont` pour le corps de la lettre. Seules les clés connues sont acceptées (`FontCatalog`).
- PDF : fichiers TTF dans `backend/resources/fonts/` (+ `manifest.json`), déclarés en `@font-face` seulement pour les polices utilisées.
- Écran : paquets npm `@fontsource/*` (`frontend/src/data/fonts.ts`).
- Régénérer les TTF : `python3 tools/build-design-fonts.py frontend/node_modules/@fontsource backend/resources/fonts` (`pip install fonttools brotli`).

## Formes et icônes
`backend/resources/design/glyphs.json` (copie identique dans `frontend/src/data/glyphs.json`, vérifiée par un test) :
24 formes (triangles, losange, étoile, flèche, vagues, blobs…) et 54 icônes tirées de bootstrap-icons (MIT).
Dans le PDF, un glyphe est un `<img>` SVG en data-URI. **DomPDF ne gère pas les dégradés SVG** : aplats uniquement.
Régénérer : `python3 tools/build-design-glyphs.py frontend/node_modules/bootstrap-icons/icons backend/resources/design/glyphs.json frontend/src/data/glyphs.json`.

## Photo et signature
Le design ne contient aucun fichier : le PDF lit `users.photo_path` / `users.signature_path`. La photo est rognée (cover) et
masquée avec GD (`PhotoMask`) car DomPDF ne sait pas arrondir une image. Sans photo/signature, l'élément n'est pas dessiné.
Un élément `signature` dans le design remplace la signature placée en bas du texte.

## Accès administrateur
Un administrateur a accès à tous les modèles premium et à des générations illimitées (serveur : `User::hasPremiumAccess()`
et `hasUnlimitedCredits()` ; interface : `useAuth().hasPremium`).

## Sécurité
Le JSON vient du navigateur et finit dans du CSS pour DomPDF : `App\Services\Templates\DesignSanitizer`
le nettoie à chaque enregistrement (liste blanche de types, de glyphes et de polices, couleurs `#rrggbb`, nombres bornés, 60 éléments max,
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
- `/admin/modeles/{slug}/editeur` : éditeur (bibliothèque Éléments/Formes/Icônes/Texte/Modèles, glisser, poignées, aimantation, sélection multiple Maj+clic, alignement, grille, Ctrl+Z/Y/A/D, flèches, calques masquables/verrouillables, 21 modèles de départ).
- `DesignCanvas` dessine un design à n'importe quelle taille (unités `cqw`) : même composant pour l'éditeur, le catalogue et la fiche modèle.

## Limites connues
- Pas de dégradés (voir ci-dessus).
- Marges : jusqu'à 110 mm à gauche/droite et 120 mm en haut, tant qu'il reste ≥ 60 × 80 mm de zone de texte.
- Pas de rotation d'éléments (DomPDF ne la gère pas de façon fiable).
- Une ellipse non circulaire se dessine comme une « pilule » (même règle à l'écran et dans le PDF).
- Les PDF déjà générés sont régénérés automatiquement quand le design change (l'empreinte inclut le design).
