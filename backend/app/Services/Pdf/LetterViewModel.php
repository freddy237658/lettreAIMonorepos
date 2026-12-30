<?php

namespace App\Services\Pdf;

use App\Services\Templates\DesignSanitizer;
use App\Services\Templates\FontCatalog;
use App\Services\Templates\GlyphCatalog;

/**
 * Transforme les données d'une lettre en variables prêtes pour la vue Blade.
 *
 * Classe volontairement "pure" : elle ne touche ni à la base de données ni à
 * Eloquent, elle reçoit des tableaux et renvoie un tableau. Résultat : on peut la
 * tester seule, et toute la logique de mise en forme est au même endroit.
 */
final class LetterViewModel
{
    public const LAYOUTS = ['minimal', 'classic', 'band', 'sidebar'];

    /** Marge haute des pages 2, 3… pour un modèle « canvas » (l'en-tête décoratif n'est que sur la 1re page). */
    private const CANVAS_NEXT_PAGE_TOP = 22;

    private const DEFAULT_PRIMARY = '#4f46e5';
    private const DEFAULT_ACCENT = '#7c3aed';

    /**
     * @param  array  $data  valeurs du formulaire dynamique (letters.data)
     * @param  array  $style  réglages de l'utilisateur (letters.style)
     * @param  array  $design  identité visuelle du modèle (templates.design)
     * @param  \Closure|null  $assetUri  transforme un chemin d'image du design en « data URI » (fourni par le service)
     * @param  \Closure|null  $photoUri  reçoit un élément « photo » ou « signature », renvoie l'image de l'utilisateur mise en forme (data URI) ou null
     */
    public static function make(
        string $title,
        string $content,
        array $data,
        array $style,
        ?string $layout,
        array $design,
        string $formattedDate,
        ?string $signatureUri,
        ?\Closure $assetUri = null,
        ?\Closure $photoUri = null,
    ): array {
        // Un modèle créé dans l'éditeur (éléments libres) utilise la mise en page « canvas » ;
        // les anciens modèles gardent leurs 4 mises en page fixes.
        $isCanvas = DesignSanitizer::hasCanvas($design);
        if ($isCanvas) {
            // Défense en profondeur : même si la base contenait un design non nettoyé, rien de brut n'arrive au CSS.
            $design = DesignSanitizer::sanitize($design);
        }

        $layout = $isCanvas ? 'canvas' : (in_array($layout, self::LAYOUTS, true) ? $layout : 'classic');

        // Priorité : réglage de l'utilisateur > design du modèle > valeur par défaut.
        $family = $style['fontFamily'] ?? $design['fontFamily'] ?? 'sans';
        // DejaVu est fourni avec DomPDF et couvre tous les accents français.
        $font = $family === 'serif' ? 'DejaVu Serif' : 'DejaVu Sans';
        $fontKeys = [];
        // Police du corps de la lettre choisie dans l'éditeur (catalogue) : prioritaire sur sans/serif.
        if ($isCanvas && FontCatalog::has($design['bodyFont'] ?? null) && ! isset($style['fontFamily'])) {
            $font = FontCatalog::cssFamily($design['bodyFont']);
            $fontKeys[] = $design['bodyFont'];
        }

        $primary = self::safeColor($design['primaryColor'] ?? null, self::DEFAULT_PRIMARY);
        $accent = self::safeColor($design['accentColor'] ?? null, self::DEFAULT_ACCENT);

        // Le frontend raisonne en pixels (curseur 12-20 px), un PDF en points : 1 px = 0,75 pt.
        $fontSize = round(self::clamp((float) ($style['fontSize'] ?? 15), 12, 20) * 0.75, 2);
        $lineHeight = self::clamp((float) ($style['lineHeight'] ?? 1.5), 1.2, 2.0);
        $margin = match ($style['margin'] ?? 'normal') {
            'narrow' => 15,
            'wide' => 30,
            default => 22,
        };
        $pageMargin = $margin.'mm';
        $headSpacer = 0.0;
        $canvas = null;

        // --- Expéditeur : uniquement ce que l'utilisateur a réellement saisi ---
        $city = self::field($data, 'ville');
        $contacts = array_values(array_filter([
            self::field($data, 'adresse'),
            $city,
            self::field($data, 'telephone'),
            self::field($data, 'email'),
        ]));

        // --- Destinataire et objet ---
        $recipient = array_values(array_filter([
            self::field($data, 'destinataire'),
            self::field($data, 'entreprise'),
        ]));
        $subject = self::field($data, 'objet', 'sujet');
        if ($subject !== null) {
            $subject = mb_strimwidth($subject, 0, 150, '…');
        }

        // --- Corps : paragraphes séparés par une ligne vide ---
        $normalized = trim(str_replace(["\r\n", "\r"], "\n", $content));
        $blocks = $normalized === '' ? [] : (preg_split('/\n{2,}/', $normalized) ?: []);

        // e() échappe le HTML : le texte de la lettre ne peut jamais injecter de balises.
        $paragraphs = array_map(
            fn (string $block) => implode('<br>', array_map('e', explode("\n", trim($block)))),
            $blocks
        );

        // --- Signature : avant le nom imprimé s'il termine la lettre, sinon à la fin ---
        $signature = ($style['signature'] ?? true) ? $signatureUri : null;
        $signatureAt = null;
        if ($signature !== null) {
            $name = self::field($data, 'nom');
            $last = count($blocks) - 1;
            $endsWithName = $name !== null && $last >= 0
                && mb_strtolower(trim($blocks[$last])) === mb_strtolower($name);

            $signatureAt = $endsWithName ? $last : count($blocks);
        }

        if ($isCanvas) {
            // Un élément « signature » placé librement remplace la signature en bas du texte.
            foreach ($design['elements'] as $el) {
                if ($el['type'] === 'signature' && ! $el['hidden']) {
                    $signature = null;
                    $signatureAt = null;
                }
            }
            $m = $design['page']['margin'];
            // @page ne peut pas avoir une marge haute différente sur la 1re page : on met une marge
            // courte pour toutes les pages et on ajoute un espaceur (headSpacer) sous l'en-tête de la page 1.
            $pageTop = min((float) $m['top'], self::CANVAS_NEXT_PAGE_TOP);
            $headSpacer = round((float) $m['top'] - $pageTop, 1);
            $pageMargin = sprintf('%smm %smm %smm %smm', $pageTop, $m['right'], $m['bottom'], $m['left']);
            $canvas = self::buildCanvas($design, $pageTop, (float) $m['left'], $data, $contacts, $assetUri, $photoUri, $fontKeys);
        }

        return [
            'title' => $title,
            'layout' => $layout,
            'pageMargin' => $pageMargin,
            'headSpacer' => $headSpacer,
            'canvas' => $canvas,
            'fontFaces' => FontCatalog::fontFaces($fontKeys),
            'font' => $font,
            'fontSize' => $fontSize,
            'lineHeight' => $lineHeight,
            'margin' => $margin,
            'primary' => $primary,
            'accent' => $accent,
            'tint' => self::tint($primary, 0.9),
            // Largeur de la bande latérale : marge + 48 mm, pour que la zone de texte
            // reste identique (42 mm) quelle que soit la marge choisie.
            'sidebarWidth' => $margin + 48,
            'senderName' => self::field($data, 'nom'),
            'senderProfession' => self::field($data, 'profession'),
            'contacts' => $contacts,
            'recipient' => $recipient,
            'placeDate' => $city !== null ? "{$city}, le {$formattedDate}" : "Le {$formattedDate}",
            'subject' => $subject,
            'paragraphs' => $paragraphs,
            'signature' => $signature,
            'signatureAt' => $signatureAt,
        ];
    }

    /**
     * Transforme les éléments du design en petits tableaux « prêts à afficher » : un style CSS
     * déjà construit (toutes les valeurs viennent du DesignSanitizer, donc bornées/validées) et
     * le texte découpé en lignes (échappé plus tard par Blade avec {{ }}).
     */
    private static function buildCanvas(array $design, float $originTop, float $originLeft, array $data, array $contacts, ?\Closure $assetUri, ?\Closure $photoUri, array &$fontKeys): array
    {
        $mm = fn (float $v): string => rtrim(rtrim(number_format($v, 2, '.', ''), '0'), '.').'mm';
        $f = fn (float $v): string => rtrim(rtrim(number_format($v, 2, '.', ''), '0'), '.');

        // Jetons que l'admin peut taper dans un texte : {{nom}}, {{contacts}}…
        $tokens = [
            'nom' => self::field($data, 'nom') ?? '',
            'profession' => self::field($data, 'profession') ?? '',
            'adresse' => self::field($data, 'adresse') ?? '',
            'ville' => self::field($data, 'ville') ?? '',
            'telephone' => self::field($data, 'telephone') ?? '',
            'email' => self::field($data, 'email') ?? '',
            'contacts' => implode("\n", $contacts),
        ];

        $elements = [];
        foreach ($design['elements'] as $el) {
            if ($el['hidden']) {
                continue;
            }
            // Les coordonnées du design sont mesurées depuis le coin de la FEUILLE ; les éléments
            // positionnés par DomPDF se mesurent depuis la zone de texte : on retranche la marge.
            $css = sprintf(
                'position:%s; left:%s; top:%s; width:%s; height:%s;',
                $el['repeat'] === 'all' ? 'fixed' : 'absolute',
                $mm($el['x'] - $originLeft), $mm($el['y'] - $originTop), $mm($el['w']), $mm($el['h'])
            );
            if ($el['opacity'] < 1) {
                $css .= ' opacity:'.$f($el['opacity']).';';
            }

            $out = ['type' => $el['type'], 'lines' => [], 'src' => null];

            switch ($el['type']) {
                case 'rect':
                case 'ellipse':
                    $sw = $el['stroke'] !== 'none' ? (float) $el['strokeWidth'] : 0.0;
                    // DomPDF ajoute la bordure à la taille (pas de box-sizing) : on la retire pour rester fidèle à l'éditeur.
                    $css = preg_replace('/width:[^;]+; height:[^;]+;/', sprintf('width:%s; height:%s;', $mm(max($el['w'] - 2 * $sw, 0.1)), $mm(max($el['h'] - 2 * $sw, 0.1))), $css);
                    if ($el['fill'] !== 'none') {
                        $css .= ' background-color:'.$el['fill'].';';
                    }
                    if ($sw > 0) {
                        $css .= ' border:'.$mm($sw).' solid '.$el['stroke'].';';
                    }
                    // Ellipse = rectangle aux coins entièrement arrondis (même règle dans l'éditeur → aperçu identique).
                    $radius = $el['type'] === 'ellipse' ? min($el['w'], $el['h']) / 2 : min((float) $el['radius'], min($el['w'], $el['h']) / 2);
                    if ($radius > 0) {
                        $css .= ' border-radius:'.$mm($radius).';';
                    }
                    break;

                case 'line':
                    if ($el['fill'] !== 'none') {
                        $css .= ' background-color:'.$el['fill'].';';
                    }
                    break;

                case 'text':
                    $text = preg_replace_callback(
                        '/\{\{\s*([a-z_]+)\s*\}\}/i',
                        fn (array $m) => $tokens[strtolower($m[1])] ?? $m[0],
                        $el['text']
                    );
                    $out['lines'] = explode("\n", str_replace(["\r\n", "\r"], "\n", $text));
                    if (FontCatalog::has($el['fontFamily'])) {
                        $fontKeys[] = $el['fontFamily'];
                        $family = "'".FontCatalog::cssFamily($el['fontFamily'])."'";
                    } else {
                        $family = match ($el['fontFamily']) {
                            'serif' => "'DejaVu Serif'",
                            'sans' => "'DejaVu Sans'",
                            default => $design['fontFamily'] === 'serif' ? "'DejaVu Serif'" : "'DejaVu Sans'",
                        };
                    }
                    $css .= sprintf(
                        ' font-family:%s; font-size:%spt; line-height:%s; color:%s; text-align:%s; font-weight:%s; font-style:%s;',
                        $family, $f($el['fontSize']), $f($el['lineHeight']), $el['color'], $el['align'],
                        $el['bold'] ? 'bold' : 'normal', $el['italic'] ? 'italic' : 'normal'
                    );
                    if ($el['uppercase']) {
                        $css .= ' text-transform:uppercase;';
                    }
                    if ($el['underline']) {
                        $css .= ' text-decoration:underline;';
                    }
                    if ($el['letterSpacing'] > 0) {
                        $css .= ' letter-spacing:'.$f($el['letterSpacing']).'pt;';
                    }
                    break;

                case 'shape':
                case 'icon':
                    $out['type'] = 'image';
                    $out['src'] = GlyphCatalog::svgDataUri($el['glyph'], $el['fill'], $el['flipX'], $el['flipY']);
                    if ($out['src'] === null) {
                        continue 2;
                    }
                    break;

                case 'photo':
                    // Pas de photo de profil : on n'affiche rien (le PDF ne montre jamais de faux visage).
                    $out['type'] = 'image';
                    $out['src'] = $photoUri ? $photoUri($el) : null;
                    if ($out['src'] === null) {
                        continue 2;
                    }
                    break;

                case 'signature':
                    $out['type'] = 'image';
                    // Ajustée dans la boîte (sans déformation) par le service, qui connaît le fichier.
                    $out['src'] = $photoUri ? $photoUri($el) : null;
                    if ($out['src'] === null) {
                        continue 2;
                    }
                    break;

                case 'image':
                    $out['src'] = $assetUri ? $assetUri($el['src']) : null;
                    if ($out['src'] === null) {
                        continue 2; // image introuvable ou format non géré : on l'ignore plutôt que de casser tout le PDF
                    }
                    break;
            }

            // DomPDF dessine les éléments « fixed » (répétés sur chaque page) PAR-DESSUS le texte de la lettre.
            // Les décors (aplats, formes, lignes, images) répétés passent donc derrière (z-index négatif) ;
            // textes, icônes, photo et signature restent au-dessus.
            if ($el['repeat'] === 'all' && in_array($el['type'], ['rect', 'ellipse', 'line', 'shape', 'image'], true)) {
                $css .= ' z-index:-1;';
            }

            $out['style'] = $css;
            $elements[] = $out;
        }

        return [
            'background' => $design['page']['background'] === '#ffffff' ? null : $design['page']['background'],
            'originTop' => $originTop,
            'originLeft' => $originLeft,
            'elements' => $elements,
        ];
    }

    /** Premier champ non vide parmi les clés données (ou null). */
    private static function field(array $data, string ...$keys): ?string
    {
        foreach ($keys as $key) {
            $value = $data[$key] ?? null;

            if (is_string($value) && trim($value) !== '') {
                return trim($value);
            }
        }

        return null;
    }

    /**
     * Les couleurs viennent de la base (saisies par un admin) et finissent dans du CSS :
     * on n'accepte que #RGB / #RRGGBB, tout le reste est remplacé par la valeur par défaut.
     * Sans ça, "red; background:url(...)" serait injecté tel quel dans la feuille de style.
     */
    private static function safeColor(mixed $value, string $default): string
    {
        if (is_string($value) && preg_match('/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/', $value, $m)) {
            $hex = strtolower($m[1]);

            if (strlen($hex) === 3) {
                $hex = $hex[0].$hex[0].$hex[1].$hex[1].$hex[2].$hex[2];
            }

            return '#'.$hex;
        }

        return $default;
    }

    /** Éclaircit une couleur en la mélangeant avec du blanc ($amount = 0 → inchangée, 1 → blanc). */
    private static function tint(string $hex, float $amount): string
    {
        [$r, $g, $b] = sscanf($hex, '#%02x%02x%02x');
        $mix = fn (int $c): int => (int) round($c + (255 - $c) * $amount);

        return sprintf('#%02x%02x%02x', $mix($r), $mix($g), $mix($b));
    }

    private static function clamp(float $value, float $min, float $max): float
    {
        return min(max($value, $min), $max);
    }
}