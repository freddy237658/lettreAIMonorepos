# Polices du générateur de lettres

Polices sous licence **SIL Open Font License 1.1** (usage commercial et embarquement dans un PDF autorisés),
issues des paquets npm `@fontsource/*` : Montserrat, Poppins, Raleway, Lato, Open Sans, Roboto, Nunito, Work Sans, Inter,
Playfair Display, Merriweather, Lora, Cormorant Garamond, Libre Baskerville, Oswald, Bebas Neue, Dancing Script, Great Vibes.

Les `.ttf` (sous-ensemble latin, accents français inclus) sont GÉNÉRÉS : `python3 tools/build-design-fonts.py <@fontsource> <ce dossier>`.
`manifest.json` liste les clés et variantes ; il est lu par `App\Services\Templates\FontCatalog`.
