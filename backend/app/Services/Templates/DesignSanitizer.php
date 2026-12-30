<?php

namespace App\Services\Templates;

/**
 * Nettoie le « document de design » envoyé par l'éditeur de modèles.
 *
 * POURQUOI : ce JSON est saisi dans le navigateur d'un admin, enregistré en base, puis
 * transformé en HTML/CSS pour DomPDF. On ne lui fait donc JAMAIS confiance : chaque valeur est
 * soit remise dans une plage autorisée (nombres), soit comparée à une liste blanche (types,
 * polices, alignements), soit validée par une expression régulière (couleurs, chemins d'images).
 * Ce qui n'est pas reconnu est supprimé. Résultat : impossible d'injecter du CSS ou du HTML.
 *
 * FORMAT (toutes les unités de longueur sont en millimètres sur une feuille A4 de 210 × 297) :
 * {
 *   version: 1,
 *   fontFamily: 'sans' | 'serif',
 *   primaryColor: '#4f46e5', accentColor: '#7c3aed',
 *   page: { background: '#ffffff', margin: { top, right, bottom, left } },
 *   bodyFont: clé du catalogue (FontCatalog) pour le corps de la lettre, ou absent,
 *   elements: [ { id, type: rect|ellipse|line|text|image|shape|icon|photo|signature, x, y, w, h, opacity,
 *                 repeat: first|all, hidden, locked, ... } ]
 *   shape/icon : { glyph (GlyphCatalog), fill, flipX, flipY } ; photo : { mask, radius, stroke, strokeWidth } ;
 *   text.fontFamily : 'inherit' | 'sans' | 'serif' | clé du FontCatalog.
 * }
 * L'ordre du tableau `elements` est l'ordre d'empilement (le dernier est au-dessus).
 */
final class DesignSanitizer
{
    public const PAGE_W = 210.0;
    public const PAGE_H = 297.0;
    public const MAX_ELEMENTS = 60;
    public const MAX_IMAGES = 10;
    public const TYPES = ['rect', 'ellipse', 'line', 'text', 'image', 'shape', 'icon', 'photo', 'signature'];
    public const PHOTO_MASKS = ['circle', 'rounded', 'square'];
    public const ASSET_DIR = 'template-assets';

    /** @return array<string, mixed> */
    public static function sanitize(?array $design): array
    {
        $design ??= [];

        $out = [
            'version' => 1,
            'fontFamily' => ($design['fontFamily'] ?? 'sans') === 'serif' ? 'serif' : 'sans',
            'primaryColor' => self::color($design['primaryColor'] ?? null, '#4f46e5'),
            'accentColor' => self::color($design['accentColor'] ?? null, '#7c3aed'),
        ];

        if (FontCatalog::has($design['bodyFont'] ?? null)) {
            $out['bodyFont'] = $design['bodyFont'];
        }

        // Anciens modèles (avant l'éditeur) : on garde leurs réglages simples tels quels.
        foreach (['headerStyle', 'logoPosition'] as $legacy) {
            if (isset($design[$legacy]) && is_string($design[$legacy])) {
                $out[$legacy] = mb_substr($design[$legacy], 0, 50);
            }
        }

        $margin = (array) ($design['page']['margin'] ?? []);
        $out['page'] = [
            'background' => self::color($design['page']['background'] ?? null, '#ffffff'),
            'margin' => [
                // Plafonds larges : une colonne latérale ou un grand en-tête (photo) demandent 70-100 mm.
                // La zone de texte restante doit rester utilisable : au moins 60 mm de large et 80 mm de haut.
                'top' => self::num($margin['top'] ?? 22, 8, 120, 22),
                'right' => self::num($margin['right'] ?? 22, 8, 110, 22),
                'bottom' => self::num($margin['bottom'] ?? 22, 8, 100, 22),
                'left' => self::num($margin['left'] ?? 22, 8, 110, 22),
            ],
        ];

        // Si les marges laissent une zone de texte minuscule, on les ramène à des valeurs raisonnables.
        $m = &$out['page']['margin'];
        if (self::PAGE_W - $m['left'] - $m['right'] < 60) {
            $m['left'] = $m['right'] = 22.0;
        }
        if (self::PAGE_H - $m['top'] - $m['bottom'] < 80) {
            $m['top'] = $m['bottom'] = 22.0;
        }
        unset($m);

        $elements = [];
        $images = 0;
        $seen = [];

        foreach (array_slice(array_values((array) ($design['elements'] ?? [])), 0, self::MAX_ELEMENTS) as $i => $raw) {
            if (! is_array($raw)) {
                continue;
            }

            $type = $raw['type'] ?? null;
            if (! in_array($type, self::TYPES, true)) {
                continue;
            }

            $id = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) ($raw['id'] ?? '')) ?: 'el'.$i;
            $id = mb_substr($id, 0, 40);
            if (isset($seen[$id])) {
                $id .= '-'.$i; // ids uniques, même si le client en a envoyé deux identiques
            }
            $seen[$id] = true;

            $w = self::num($raw['w'] ?? 40, 0.2, self::PAGE_W, 40);
            $h = self::num($raw['h'] ?? 20, 0.2, self::PAGE_H, 20);

            $el = [
                'id' => $id,
                'type' => $type,
                'x' => self::num($raw['x'] ?? 0, -50, self::PAGE_W, 0),
                'y' => self::num($raw['y'] ?? 0, -50, self::PAGE_H, 0),
                'w' => $w,
                'h' => $h,
                'opacity' => self::num($raw['opacity'] ?? 1, 0, 1, 1, 2),
                // 'first' = seulement sur la 1re page (en-tête) ; 'all' = répété sur toutes les pages.
                'repeat' => ($raw['repeat'] ?? 'first') === 'all' ? 'all' : 'first',
                'name' => mb_substr(strip_tags((string) ($raw['name'] ?? '')), 0, 60),
                // hidden : calque masqué (ni à l'écran ni dans le PDF) ; locked : verrouillé dans l'éditeur seulement.
                'hidden' => (bool) ($raw['hidden'] ?? false),
                'locked' => (bool) ($raw['locked'] ?? false),
            ];

            switch ($type) {
                case 'rect':
                case 'ellipse':
                    $el['fill'] = self::colorOrNone($raw['fill'] ?? null, '#4f46e5');
                    $el['stroke'] = self::colorOrNone($raw['stroke'] ?? null, 'none');
                    $el['strokeWidth'] = self::num($raw['strokeWidth'] ?? 0, 0, 10, 0, 2);
                    $el['radius'] = $type === 'rect' ? self::num($raw['radius'] ?? 0, 0, 100, 0, 2) : 0.0;
                    break;

                case 'line':
                    // Une ligne = un rectangle fin : l'épaisseur est la hauteur (h).
                    $el['fill'] = self::colorOrNone($raw['fill'] ?? null, '#4f46e5');
                    break;

                case 'text':
                    $el['text'] = mb_substr((string) ($raw['text'] ?? ''), 0, 600);
                    $el['fontSize'] = self::num($raw['fontSize'] ?? 12, 5, 80, 12, 1);
                    $el['bold'] = (bool) ($raw['bold'] ?? false);
                    $el['italic'] = (bool) ($raw['italic'] ?? false);
                    $el['uppercase'] = (bool) ($raw['uppercase'] ?? false);
                    $el['letterSpacing'] = self::num($raw['letterSpacing'] ?? 0, 0, 10, 0, 1);
                    $el['lineHeight'] = self::num($raw['lineHeight'] ?? 1.3, 0.9, 2.5, 1.3, 2);
                    $el['align'] = in_array($raw['align'] ?? null, ['left', 'center', 'right'], true) ? $raw['align'] : 'left';
                    $el['color'] = self::color($raw['color'] ?? null, '#1f2937');
                    $el['underline'] = (bool) ($raw['underline'] ?? false);
                    $ff = $raw['fontFamily'] ?? null;
                    $el['fontFamily'] = (in_array($ff, ['serif', 'sans'], true) || FontCatalog::has($ff)) ? $ff : 'inherit';
                    break;

                case 'shape':
                case 'icon':
                    $glyph = GlyphCatalog::get((string) ($raw['glyph'] ?? ''));
                    if ($glyph === null || $glyph['kind'] !== $type) {
                        continue 2;
                    }
                    $el['glyph'] = $raw['glyph'];
                    $el['fill'] = self::color($raw['fill'] ?? null, '#4f46e5');
                    $el['flipX'] = (bool) ($raw['flipX'] ?? false);
                    $el['flipY'] = (bool) ($raw['flipY'] ?? false);
                    break;

                case 'photo':
                    // La photo est celle du profil de l'utilisateur de la lettre : le design ne contient aucun fichier.
                    $el['mask'] = in_array($raw['mask'] ?? null, self::PHOTO_MASKS, true) ? $raw['mask'] : 'circle';
                    $el['radius'] = self::num($raw['radius'] ?? 6, 0, 100, 6, 2);
                    $el['stroke'] = self::colorOrNone($raw['stroke'] ?? null, 'none');
                    $el['strokeWidth'] = self::num($raw['strokeWidth'] ?? 0, 0, 10, 0, 2);
                    break;

                case 'signature':
                    // Signature enregistrée dans le profil de l'utilisateur, ajustée dans la boîte sans déformation.
                    break;

                case 'image':
                    if (++$images > self::MAX_IMAGES) {
                        continue 2;
                    }
                    $src = (string) ($raw['src'] ?? '');
                    // Uniquement des fichiers qu'on a nous-mêmes déposés via l'API d'upload.
                    if (! preg_match('#^'.self::ASSET_DIR.'/[a-zA-Z0-9_-]{8,64}\.(png|jpg)$#', $src)) {
                        continue 2;
                    }
                    $el['src'] = $src;
                    $el['radius'] = self::num($raw['radius'] ?? 0, 0, 100, 0, 2);
                    break;
            }

            $elements[] = $el;
        }

        $out['elements'] = $elements;

        return $out;
    }

    /** Vrai si le design contient au moins un élément libre (sinon on utilise les mises en page classiques). */
    public static function hasCanvas(?array $design): bool
    {
        return ! empty($design['elements']) && is_array($design['elements']);
    }

    private static function num(mixed $v, float $min, float $max, float $default, int $decimals = 1): float
    {
        if (! is_numeric($v)) {
            return $default;
        }

        return round(min(max((float) $v, $min), $max), $decimals);
    }

    private static function color(mixed $v, string $default): string
    {
        if (is_string($v) && preg_match('/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/', $v, $m)) {
            $hex = strtolower($m[1]);
            if (strlen($hex) === 3) {
                $hex = $hex[0].$hex[0].$hex[1].$hex[1].$hex[2].$hex[2];
            }

            return '#'.$hex;
        }

        return $default;
    }

    /** Une couleur valide, le mot « none » (pas de remplissage / pas de contour), ou la valeur par défaut. */
    private static function colorOrNone(mixed $v, string $default): string
    {
        if ($v === 'none') {
            return 'none';
        }

        if (is_string($v) && preg_match('/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/', $v)) {
            return self::color($v, '#000000');
        }

        return $default;
    }
}
