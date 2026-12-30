#!/usr/bin/env python3
"""
Génère les polices TTF utilisées par le PDF (DomPDF ne lit ni woff ni woff2) à partir des paquets
npm @fontsource (licence SIL OFL), pour que l'éditeur (navigateur) et le PDF aient EXACTEMENT les mêmes polices.

Usage :  python3 tools/build-design-fonts.py <dossier node_modules/@fontsource> <dossier de sortie>
Prérequis : pip install fonttools brotli
Sortie    : <clé>-regular.ttf, <clé>-bold.ttf, <clé>-italic.ttf (seulement ceux qui existent) + manifest.json
"""
import json, os, sys
from fontTools.ttLib import TTFont

# clé de police (utilisée dans le JSON du design) -> (paquet fontsource, nom affiché)
FONTS = {
    "montserrat": ("montserrat", "Montserrat"), "poppins": ("poppins", "Poppins"), "raleway": ("raleway", "Raleway"),
    "lato": ("lato", "Lato"), "opensans": ("open-sans", "Open Sans"), "roboto": ("roboto", "Roboto"),
    "nunito": ("nunito", "Nunito"), "worksans": ("work-sans", "Work Sans"), "inter": ("inter", "Inter"),
    "playfair": ("playfair-display", "Playfair Display"), "merriweather": ("merriweather", "Merriweather"),
    "lora": ("lora", "Lora"), "cormorant": ("cormorant-garamond", "Cormorant Garamond"),
    "baskerville": ("libre-baskerville", "Libre Baskerville"), "oswald": ("oswald", "Oswald"),
    "bebas": ("bebas-neue", "Bebas Neue"), "dancing": ("dancing-script", "Dancing Script"),
    "greatvibes": ("great-vibes", "Great Vibes"),
}
VARIANTS = {"regular": "400-normal", "bold": "700-normal", "italic": "400-italic"}

def main(src, out):
    os.makedirs(out, exist_ok=True)
    manifest = {}
    for key, (pkg, label) in FONTS.items():
        have = []
        for variant, suffix in VARIANTS.items():
            path = os.path.join(src, pkg, "files", f"{pkg}-latin-{suffix}.woff2")
            if not os.path.exists(path):
                continue
            font = TTFont(path)
            if "fvar" in font:
                raise SystemExit(f"{path} est une police variable : non gérée")
            font.flavor = None  # woff2 -> ttf
            font.save(os.path.join(out, f"{key}-{variant}.ttf"))
            have.append(variant)
        manifest[key] = {"label": label, "variants": have}
    with open(os.path.join(out, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)
    print(json.dumps(manifest, ensure_ascii=False))

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
