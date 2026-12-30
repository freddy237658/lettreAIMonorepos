<?php

namespace App\Services\Pdf;

/**
 * Découpe une photo (rognage « cover » + masque rond / arrondi) et renvoie un PNG en « data URI ».
 *
 * POURQUOI : DomPDF ne sait pas arrondir une image (ni border-radius sur <img>, ni object-fit).
 * On « cuit » donc le résultat en pixels avec GD : l'image finale a exactement le ratio de la boîte
 * du design, des coins transparents et, au besoin, un contour de couleur.
 */
final class PhotoMask
{
    private const PX_PER_MM = 8;   // ≈ 200 dpi : net à l'impression
    private const MAX_PX = 900;

    /**
     * @param  string  $binary  contenu du fichier image (PNG/JPEG)
     * @param  string  $mask  circle | rounded | square
     * @param  float  $radiusMm  rayon des coins (mask = rounded)
     * @param  string  $stroke  '#rrggbb' ou 'none'
     */
    public static function render(string $binary, float $wMm, float $hMm, string $mask, float $radiusMm, string $stroke, float $strokeMm): ?string
    {
        $src = @imagecreatefromstring($binary);
        if ($src === false) {
            return null;
        }

        $scale = min(self::PX_PER_MM, self::MAX_PX / max($wMm, $hMm, 1));
        $w = max(2, (int) round($wMm * $scale));
        $h = max(2, (int) round($hMm * $scale));

        // 1) Rognage « cover » : on remplit la boîte, on coupe ce qui dépasse, centré.
        $sw = imagesx($src);
        $sh = imagesy($src);
        $ratio = max($w / $sw, $h / $sh);
        $cropW = (int) round($w / $ratio);
        $cropH = (int) round($h / $ratio);
        $cropX = (int) floor(($sw - $cropW) / 2);
        $cropY = (int) floor(($sh - $cropH) / 2);

        $dst = imagecreatetruecolor($w, $h);
        imagealphablending($dst, false);
        imagesavealpha($dst, true);
        imagefill($dst, 0, 0, imagecolorallocatealpha($dst, 0, 0, 0, 127));
        imagecopyresampled($dst, $src, 0, 0, $cropX, $cropY, $w, $h, $cropW, $cropH);
        imagedestroy($src);

        // 2) Masque : distance signée au bord d'un rectangle arrondi (négative à l'intérieur).
        $radius = match ($mask) {
            'circle' => min($w, $h) / 2,
            'rounded' => min($radiusMm * $scale, min($w, $h) / 2),
            default => 0.0,
        };
        $band = $stroke !== 'none' ? $strokeMm * $scale : 0.0;
        [$sr, $sg, $sb] = $band > 0 ? sscanf($stroke, '#%02x%02x%02x') : [0, 0, 0];

        $hx = $w / 2;
        $hy = $h / 2;
        for ($y = 0; $y < $h; $y++) {
            for ($x = 0; $x < $w; $x++) {
                $qx = abs($x + 0.5 - $hx) - ($hx - $radius);
                $qy = abs($y + 0.5 - $hy) - ($hy - $radius);
                $d = sqrt(max($qx, 0) ** 2 + max($qy, 0) ** 2) + min(max($qx, $qy), 0) - $radius;

                if ($d < -$band - 1) {
                    continue; // franchement à l'intérieur : pixel de la photo inchangé
                }

                $cover = max(0.0, min(1.0, 0.5 - $d)); // 1 = dedans, 0 = dehors (bord adouci sur 1 px)
                if ($cover <= 0) {
                    imagesetpixel($dst, $x, $y, imagecolorallocatealpha($dst, 0, 0, 0, 127));
                    continue;
                }

                $rgba = imagecolorat($dst, $x, $y);
                [$r, $g, $b] = [($rgba >> 16) & 255, ($rgba >> 8) & 255, $rgba & 255];
                if ($band > 0) {
                    $ring = max(0.0, min(1.0, $d + $band + 0.5)); // 1 dans la bande de contour
                    $r = (int) round($r * (1 - $ring) + $sr * $ring);
                    $g = (int) round($g * (1 - $ring) + $sg * $ring);
                    $b = (int) round($b * (1 - $ring) + $sb * $ring);
                }
                imagesetpixel($dst, $x, $y, imagecolorallocatealpha($dst, $r, $g, $b, (int) round(127 * (1 - $cover))));
            }
        }

        ob_start();
        imagepng($dst, null, 6);
        $png = (string) ob_get_clean();
        imagedestroy($dst);

        return 'data:image/png;base64,'.base64_encode($png);
    }

    /** Place une image (ex. signature) dans une boîte, sans la déformer, sur fond transparent. */
    public static function contain(string $binary, float $wMm, float $hMm): ?string
    {
        $src = @imagecreatefromstring($binary);
        if ($src === false) {
            return null;
        }

        $scale = min(self::PX_PER_MM, self::MAX_PX / max($wMm, $hMm, 1));
        $w = max(2, (int) round($wMm * $scale));
        $h = max(2, (int) round($hMm * $scale));

        $dst = imagecreatetruecolor($w, $h);
        imagealphablending($dst, false);
        imagesavealpha($dst, true);
        imagefill($dst, 0, 0, imagecolorallocatealpha($dst, 0, 0, 0, 127));

        $ratio = min($w / imagesx($src), $h / imagesy($src));
        $tw = max(1, (int) round(imagesx($src) * $ratio));
        $th = max(1, (int) round(imagesy($src) * $ratio));
        imagealphablending($dst, true);
        imagecopyresampled($dst, $src, (int) (($w - $tw) / 2), (int) (($h - $th) / 2), 0, 0, $tw, $th, imagesx($src), imagesy($src));
        imagedestroy($src);

        ob_start();
        imagepng($dst, null, 6);
        $png = (string) ob_get_clean();
        imagedestroy($dst);

        return 'data:image/png;base64,'.base64_encode($png);
    }
}
