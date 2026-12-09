<?php

namespace App\Services\Pdf;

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

    private const DEFAULT_PRIMARY = '#4f46e5';
    private const DEFAULT_ACCENT = '#7c3aed';

    /**
     * @param  array  $data  valeurs du formulaire dynamique (letters.data)
     * @param  array  $style  réglages de l'utilisateur (letters.style)
     * @param  array  $design  identité visuelle du modèle (templates.design)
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
    ): array {
        $layout = in_array($layout, self::LAYOUTS, true) ? $layout : 'classic';

        // Priorité : réglage de l'utilisateur > design du modèle > valeur par défaut.
        $family = $style['fontFamily'] ?? $design['fontFamily'] ?? 'sans';
        // DejaVu est fourni avec DomPDF et couvre tous les accents français.
        $font = $family === 'serif' ? 'DejaVu Serif' : 'DejaVu Sans';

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

        return [
            'title' => $title,
            'layout' => $layout,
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