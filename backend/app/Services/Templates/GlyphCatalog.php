<?php

namespace App\Services\Templates;

/**
 * Catalogue des formes (triangle, vague, blob…) et des icônes (téléphone, e-mail…) de l'éditeur.
 * Source : resources/design/glyphs.json, généré par tools/build-design-glyphs.py et copié à l'identique
 * dans le frontend (un test vérifie que les deux copies sont identiques).
 */
final class GlyphCatalog
{
    /** @var array<string, array{label: string, group: string, kind: string, viewBox: string, fit: string, rule: string, d: string}>|null */
    private static ?array $glyphs = null;

    public static function all(): array
    {
        return self::$glyphs ??= json_decode(
            (string) file_get_contents(resource_path('design/glyphs.json')),
            true,
            512,
            JSON_THROW_ON_ERROR
        );
    }

    public static function has(?string $id): bool
    {
        return is_string($id) && isset(self::all()[$id]);
    }

    public static function get(string $id): ?array
    {
        return self::all()[$id] ?? null;
    }

    /**
     * SVG d'un glyphe, encodé en « data URI » pour un <img> (DomPDF sait le dessiner en vectoriel).
     * Les valeurs injectées (couleur, identifiant) ont déjà été validées par le DesignSanitizer ;
     * le tracé vient du catalogue, jamais de l'utilisateur.
     * NB : les dégradés SVG ne sont PAS gérés par DomPDF (ils sortent en noir) : aplat uniquement.
     */
    public static function svgDataUri(string $id, string $fill, bool $flipX = false, bool $flipY = false): ?string
    {
        $g = self::get($id);
        if ($g === null) {
            return null;
        }

        [, , $vw, $vh] = array_map('floatval', explode(' ', $g['viewBox']));
        $transform = '';
        if ($flipX || $flipY) {
            $transform = sprintf(
                ' transform="translate(%s %s) scale(%s %s)"',
                $flipX ? $vw : 0, $flipY ? $vh : 0, $flipX ? -1 : 1, $flipY ? -1 : 1
            );
        }

        $svg = sprintf(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="%s" preserveAspectRatio="%s"><path fill="%s" fill-rule="%s" d="%s"%s/></svg>',
            $g['viewBox'], $g['fit'] === 'contain' ? 'xMidYMid meet' : 'none', $fill, $g['rule'], $g['d'], $transform
        );

        return 'data:image/svg+xml;base64,'.base64_encode($svg);
    }
}
