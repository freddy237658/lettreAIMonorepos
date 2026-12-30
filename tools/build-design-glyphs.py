#!/usr/bin/env python3
"""
Génère le catalogue de formes et d'icônes de l'éditeur de modèles (un seul JSON copié côté backend ET frontend).
 - formes : tracés à la main, viewBox 100x100, étirables ;
 - icônes : extraites de bootstrap-icons (MIT, viewBox 16x16), proportions conservées.
Un test PHP vérifie que les deux copies sont identiques.

Usage : python3 tools/build-design-glyphs.py <chemin vers node_modules/bootstrap-icons/icons>
"""
import json, re, sys, os

SHAPES = {
  # id: (libellé, groupe, tracé 100x100)
  "triangle":        ("Triangle", "Formes", "M50 0 L100 100 L0 100 Z"),
  "triangle-right":  ("Triangle rectangle", "Formes", "M0 0 L100 100 L0 100 Z"),
  "triangle-corner": ("Coin diagonal", "Formes", "M0 0 L100 0 L0 100 Z"),
  "triangle-corner-r": ("Coin diagonal (droite)", "Formes", "M0 0 L100 0 L100 100 Z"),
  "diamond":         ("Losange", "Formes", "M50 0 L100 50 L50 100 L0 50 Z"),
  "parallelogram":   ("Parallélogramme", "Formes", "M25 0 L100 0 L75 100 L0 100 Z"),
  "trapezoid":       ("Trapèze", "Formes", "M18 0 L82 0 L100 100 L0 100 Z"),
  "pentagon":        ("Pentagone", "Formes", "M50 0 L100 38 L81 100 L19 100 L0 38 Z"),
  "hexagon":         ("Hexagone", "Formes", "M25 5 L75 5 L100 50 L75 95 L25 95 L0 50 Z"),
  "star":            ("Étoile", "Formes", "M50 0 L61 35 L98 35 L68 57 L79 91 L50 70 L21 91 L32 57 L2 35 L39 35 Z"),
  "arrow-right":     ("Flèche", "Formes", "M0 35 L60 35 L60 8 L100 50 L60 92 L60 65 L0 65 Z"),
  "chevron":         ("Chevron", "Formes", "M0 0 L60 0 L100 50 L60 100 L0 100 L40 50 Z"),
  "cross":           ("Croix", "Formes", "M35 0 L65 0 L65 35 L100 35 L100 65 L65 65 L65 100 L35 100 L35 65 L0 65 L0 35 L35 35 Z"),
  "semicircle":      ("Demi-cercle", "Courbes", "M0 100 C0 44.8 22.4 0 50 0 C77.6 0 100 44.8 100 100 Z"),
  "quarter-circle":  ("Quart de cercle", "Courbes", "M0 0 L100 0 C100 55.2 55.2 100 0 100 Z"),
  "quarter-circle-r": ("Quart de cercle (droite)", "Courbes", "M100 0 L100 100 C44.8 100 0 55.2 0 0 Z"),
  "ring":            ("Anneau", "Courbes", "M50 0 C77.6 0 100 22.4 100 50 C100 77.6 77.6 100 50 100 C22.4 100 0 77.6 0 50 C0 22.4 22.4 0 50 0 Z M50 18 C32.3 18 18 32.3 18 50 C18 67.7 32.3 82 50 82 C67.7 82 82 67.7 82 50 C82 32.3 67.7 18 50 18 Z"),
  "wave-top":        ("Bandeau courbe (haut)", "Courbes", "M0 0 L100 0 L100 68 C78 100 22 100 0 68 Z"),
  "wave-bottom":     ("Bandeau courbe (bas)", "Courbes", "M0 100 L100 100 L100 32 C78 0 22 0 0 32 Z"),
  "wave-s":          ("Vague", "Courbes", "M0 0 L100 0 L100 55 C85 85 70 85 50 55 C30 25 15 25 0 55 Z"),
  "wave-s-bottom":   ("Vague (bas)", "Courbes", "M0 100 L100 100 L100 45 C85 15 70 15 50 45 C30 75 15 75 0 45 Z"),
  "swoosh":          ("Virgule", "Courbes", "M0 0 L100 0 L100 38 C72 30 42 56 30 100 L0 100 Z"),
  "swoosh-br":       ("Virgule (bas droite)", "Courbes", "M100 100 L0 100 L0 62 C28 70 58 44 70 0 L100 0 Z"),
  "blob-1":          ("Forme organique 1", "Courbes", "M62 2 C90 8 100 38 88 66 C76 94 38 104 14 80 C-6 58 14 24 38 10 C46 5 54 0 62 2 Z"),
  "blob-2":          ("Forme organique 2", "Courbes", "M20 8 C48 -6 84 6 94 36 C104 66 80 96 48 96 C16 96 -8 70 4 40 C8 26 12 12 20 8 Z"),
  "drop":            ("Goutte", "Courbes", "M50 0 C50 0 100 52 100 68 C100 86 78 100 50 100 C22 100 0 86 0 68 C0 52 50 0 50 0 Z"),
}

ICONS = {
  "telephone-fill": "Téléphone", "envelope-fill": "E-mail", "geo-alt-fill": "Lieu", "house-fill": "Maison", "globe2": "Site web",
  "linkedin": "LinkedIn", "github": "GitHub", "whatsapp": "WhatsApp", "facebook": "Facebook", "instagram": "Instagram", "twitter-x": "X",
  "person-fill": "Personne", "people-fill": "Équipe", "briefcase-fill": "Mallette", "building": "Entreprise", "mortarboard-fill": "Diplôme",
  "award-fill": "Récompense", "trophy-fill": "Trophée", "star-fill": "Étoile", "heart-fill": "Cœur", "check-circle-fill": "Validé",
  "calendar-event-fill": "Agenda", "clock-fill": "Horloge", "link-45deg": "Lien", "at": "Arobase", "paperclip": "Pièce jointe",
  "pencil-fill": "Crayon", "file-earmark-text-fill": "Document", "journal-text": "Carnet", "quote": "Citation", "chat-dots-fill": "Message",
  "send-fill": "Envoyer", "translate": "Langues", "laptop": "Ordinateur", "tools": "Outils", "wrench": "Clé", "lightbulb-fill": "Idée",
  "rocket-takeoff-fill": "Fusée", "graph-up-arrow": "Croissance", "shield-check": "Sécurité", "gem": "Diamant", "bookmark-fill": "Marque-page",
  "flag-fill": "Drapeau", "lightning-fill": "Éclair", "camera-fill": "Photo", "printer-fill": "Imprimante", "cart-fill": "Panier",
  "cup-hot-fill": "Café", "tree-fill": "Arbre", "palette-fill": "Palette", "code-slash": "Code", "heart-pulse-fill": "Santé",
}

def parse_icon(path):
    svg = open(path, encoding="utf-8").read()
    if re.search(r"<(circle|rect|ellipse|polygon|line|g)\b", svg):
        return None
    paths = re.findall(r'<path\b([^>]*)/?>', svg)
    if not paths:
        return None
    ds, evenodd = [], False
    for attrs in paths:
        m = re.search(r'\bd="([^"]+)"', attrs)
        if not m:
            return None
        ds.append(m.group(1))
        if "evenodd" in attrs:
            evenodd = True
    return " ".join(ds), evenodd

def main(icons_dir, out_paths):
    glyphs = {}
    for gid, (label, group, d) in SHAPES.items():
        glyphs[gid] = {"label": label, "group": group, "kind": "shape", "viewBox": "0 0 100 100", "fit": "stretch", "rule": "evenodd" if gid == "ring" else "nonzero", "d": d}
    skipped = []
    for name, label in ICONS.items():
        p = os.path.join(icons_dir, name + ".svg")
        parsed = parse_icon(p) if os.path.exists(p) else None
        if not parsed:
            skipped.append(name); continue
        d, evenodd = parsed
        glyphs["i-" + name] = {"label": label, "group": "Icônes", "kind": "icon", "viewBox": "0 0 16 16", "fit": "contain", "rule": "evenodd" if evenodd else "nonzero", "d": d}
    for out in out_paths:
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, "w", encoding="utf-8") as f:
            json.dump(glyphs, f, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    print(len(glyphs), "glyphes ;", "ignorés :", skipped)

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
