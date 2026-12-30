<?php

namespace App\Services\Templates;

/**
 * Polices proposées dans l'éditeur (toutes sous licence SIL OFL, voir resources/fonts/README.md).
 *
 * Le design ne stocke qu'une CLÉ (« montserrat »), jamais un nom de fichier ou une valeur CSS :
 * c'est cette liste blanche qui décide quelles polices existent, et donc quels fichiers peuvent être lus.
 * La même liste existe côté navigateur (frontend/src/data/fonts.ts) ; manifest.json en est la source.
 */
final class FontCatalog
{
    /** @var array<string, array{label: string, variants: string[]}>|null */
    private static ?array $manifest = null;

    /** @return array<string, array{label: string, variants: string[]}> */
    public static function all(): array
    {
        return self::$manifest ??= json_decode(
            (string) file_get_contents(resource_path('fonts/manifest.json')),
            true,
            512,
            JSON_THROW_ON_ERROR
        );
    }

    public static function has(?string $key): bool
    {
        return is_string($key) && isset(self::all()[$key]);
    }

    /** Chemin absolu du fichier TTF, ou null si cette variante n'existe pas pour cette police. */
    public static function path(string $key, string $variant): ?string
    {
        if (! self::has($key) || ! in_array($variant, self::all()[$key]['variants'], true)) {
            return null;
        }

        return resource_path("fonts/{$key}-{$variant}.ttf");
    }

    /** Nom CSS interne (préfixé pour ne jamais entrer en conflit avec les polices système). */
    public static function cssFamily(string $key): string
    {
        return 'lai-'.$key;
    }

    /**
     * Génère les règles @font-face des polices utilisées par un design.
     *
     * @param  string[]  $keys
     * @return array<int, array{family: string, weight: string, style: string, path: string}>
     */
    public static function fontFaces(array $keys): array
    {
        $faces = [];
        foreach (array_unique($keys) as $key) {
            foreach (['regular' => ['normal', 'normal'], 'bold' => ['bold', 'normal'], 'italic' => ['normal', 'italic']] as $variant => [$weight, $style]) {
                if ($path = self::path($key, $variant)) {
                    $faces[] = ['family' => self::cssFamily($key), 'weight' => $weight, 'style' => $style, 'path' => $path];
                }
            }
        }

        return $faces;
    }
}
