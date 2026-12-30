export type ShowcaseVariant =
  | 'motivation'
  | 'administratif'
  | 'personnel'
  | 'etudes'
  | 'candidature'
  | 'relance'
  | 'recommandation'
  | 'recours'
  | 'attestation'
  | 'resiliation'
  | 'inscription'
  | 'bourse'
  | 'convention'
  | 'remerciements'
  | 'excuses'
  | 'invitation'
  | 'professionnel'
  | 'commercial'
  | 'recouvrement'
  | 'collaboration'
  | 'premium-motivation'
  | 'premium-professionnel'
  | 'premium-illimite'
  | 'premium-signature'

/** Données STRUCTURELLES (liens, icônes, couleurs, images). Les textes sont dans src/i18n (showcase.cards[id]). */
export interface ShowcaseCard {
  id: ShowcaseVariant
  categories: string[]
  to: string
  icon: string
  chip: string
  bg: string
  preview: ShowcaseVariant
  /** Chemin d'une image de modèle (le texte alternatif est traduit dans src/i18n). */
  image?: string
}

export const SHOWCASE_CATEGORY_IDS = ["tous", "emploi", "administratif", "etudes", "professionnel", "personnel", "premium"] as const

export const SHOWCASE_CARDS: ShowcaseCard[] = [
  {
    "id": "motivation",
    "categories": [
      "tous",
      "emploi"
    ],
    "to": "/categories/emploi",
    "icon": "bi-briefcase-fill",
    "chip": "bg-sky-100 text-sky-700",
    "bg": "bg-gradient-to-br from-blue-50 to-indigo-100/70",
    "preview": "motivation",
    "image": "/images/lettres/photo_2026-10-16_14-39-31.jpg"
  },
  {
    "id": "administratif",
    "categories": [
      "tous",
      "administratif"
    ],
    "to": "/categories/administratif",
    "icon": "bi-buildings-fill",
    "chip": "bg-emerald-100 text-emerald-700",
    "bg": "bg-gradient-to-br from-emerald-50 to-teal-100/70",
    "preview": "administratif",
    "image": "/images/lettres/photo_2026-10-16_14-39-33%20(3).jpg"
  },
  {
    "id": "personnel",
    "categories": [
      "tous",
      "personnel"
    ],
    "to": "/categories/personnel",
    "icon": "bi-heart-fill",
    "chip": "bg-rose-100 text-rose-600",
    "bg": "bg-gradient-to-br from-pink-50 to-rose-100/70",
    "preview": "personnel"
  },
  {
    "id": "etudes",
    "categories": [
      "tous",
      "etudes"
    ],
    "to": "/categories/scolaire",
    "icon": "bi-mortarboard-fill",
    "chip": "bg-violet-100 text-violet-700",
    "bg": "bg-gradient-to-br from-violet-50 to-purple-100/70",
    "preview": "etudes"
  },
  {
    "id": "candidature",
    "categories": [
      "emploi"
    ],
    "to": "/categories/emploi",
    "icon": "bi-person-badge-fill",
    "chip": "bg-cyan-100 text-cyan-700",
    "bg": "bg-gradient-to-br from-cyan-50 to-sky-100/70",
    "preview": "candidature",
    "image": "/images/lettres/photo_2026-10-16_14-39-33.jpg"
  },
  {
    "id": "relance",
    "categories": [
      "emploi"
    ],
    "to": "/categories/emploi",
    "icon": "bi-arrow-repeat",
    "chip": "bg-amber-100 text-amber-700",
    "bg": "bg-gradient-to-br from-amber-50 to-orange-100/70",
    "preview": "relance"
  },
  {
    "id": "recommandation",
    "categories": [
      "emploi"
    ],
    "to": "/categories/emploi",
    "icon": "bi-star-fill",
    "chip": "bg-fuchsia-100 text-fuchsia-700",
    "bg": "bg-gradient-to-br from-fuchsia-50 to-pink-100/70",
    "preview": "recommandation"
  },
  {
    "id": "recours",
    "categories": [
      "administratif"
    ],
    "to": "/categories/administratif",
    "icon": "bi-megaphone-fill",
    "chip": "bg-lime-100 text-lime-700",
    "bg": "bg-gradient-to-br from-lime-50 to-emerald-100/70",
    "preview": "recours"
  },
  {
    "id": "attestation",
    "categories": [
      "administratif"
    ],
    "to": "/categories/administratif",
    "icon": "bi-file-earmark-check-fill",
    "chip": "bg-teal-100 text-teal-700",
    "bg": "bg-gradient-to-br from-teal-50 to-cyan-100/70",
    "preview": "attestation"
  },
  {
    "id": "resiliation",
    "categories": [
      "administratif"
    ],
    "to": "/categories/administratif",
    "icon": "bi-file-earmark-x-fill",
    "chip": "bg-rose-100 text-rose-600",
    "bg": "bg-gradient-to-br from-rose-50 to-red-100/70",
    "preview": "resiliation"
  },
  {
    "id": "inscription",
    "categories": [
      "etudes"
    ],
    "to": "/categories/scolaire",
    "icon": "bi-journal-text",
    "chip": "bg-fuchsia-100 text-fuchsia-700",
    "bg": "bg-gradient-to-br from-fuchsia-50 to-violet-100/70",
    "preview": "inscription"
  },
  {
    "id": "bourse",
    "categories": [
      "etudes"
    ],
    "to": "/categories/scolaire",
    "icon": "bi-cash-stack",
    "chip": "bg-indigo-100 text-indigo-700",
    "bg": "bg-gradient-to-br from-indigo-50 to-blue-100/70",
    "preview": "bourse"
  },
  {
    "id": "convention",
    "categories": [
      "etudes"
    ],
    "to": "/categories/scolaire",
    "icon": "bi-file-earmark-text-fill",
    "chip": "bg-sky-100 text-sky-700",
    "bg": "bg-gradient-to-br from-sky-50 to-indigo-100/70",
    "preview": "convention"
  },
  {
    "id": "remerciements",
    "categories": [
      "personnel"
    ],
    "to": "/categories/personnel",
    "icon": "bi-envelope-heart-fill",
    "chip": "bg-pink-100 text-pink-600",
    "bg": "bg-gradient-to-br from-rose-50 to-pink-100/70",
    "preview": "remerciements"
  },
  {
    "id": "excuses",
    "categories": [
      "personnel"
    ],
    "to": "/categories/personnel",
    "icon": "bi-chat-square-heart-fill",
    "chip": "bg-amber-100 text-amber-700",
    "bg": "bg-gradient-to-br from-amber-50 to-yellow-100/70",
    "preview": "excuses"
  },
  {
    "id": "invitation",
    "categories": [
      "personnel"
    ],
    "to": "/categories/personnel",
    "icon": "bi-calendar-heart-fill",
    "chip": "bg-purple-100 text-purple-700",
    "bg": "bg-gradient-to-br from-purple-50 to-fuchsia-100/70",
    "preview": "invitation"
  },
  {
    "id": "professionnel",
    "categories": [
      "professionnel"
    ],
    "to": "/categories/professionnel",
    "icon": "bi-diagram-3-fill",
    "chip": "bg-indigo-100 text-indigo-700",
    "bg": "bg-gradient-to-br from-indigo-50 to-sky-100/70",
    "preview": "professionnel",
    "image": "/images/lettres/photo_2026-10-16_14-39-32.jpg"
  },
  {
    "id": "commercial",
    "categories": [
      "professionnel"
    ],
    "to": "/categories/professionnel",
    "icon": "bi-graph-up-arrow",
    "chip": "bg-sky-100 text-sky-700",
    "bg": "bg-gradient-to-br from-slate-50 to-sky-100/70",
    "preview": "commercial"
  },
  {
    "id": "recouvrement",
    "categories": [
      "professionnel"
    ],
    "to": "/categories/professionnel",
    "icon": "bi-cash-coin",
    "chip": "bg-rose-100 text-rose-600",
    "bg": "bg-gradient-to-br from-rose-50 to-orange-100/70",
    "preview": "recouvrement"
  },
  {
    "id": "collaboration",
    "categories": [
      "professionnel"
    ],
    "to": "/categories/professionnel",
    "icon": "bi-people-fill",
    "chip": "bg-teal-100 text-teal-700",
    "bg": "bg-gradient-to-br from-teal-50 to-emerald-100/70",
    "preview": "collaboration"
  },
  {
    "id": "premium-motivation",
    "categories": [
      "premium"
    ],
    "to": "/tarifs",
    "icon": "bi-crown-fill",
    "chip": "bg-amber-100 text-amber-700",
    "bg": "bg-gradient-to-br from-indigo-100 via-violet-50 to-purple-100",
    "preview": "premium-motivation",
    "image": "/images/lettres/photo_2026-10-16_14-39-33%20(2).jpg"
  },
  {
    "id": "premium-professionnel",
    "categories": [
      "premium"
    ],
    "to": "/tarifs",
    "icon": "bi-crown-fill",
    "chip": "bg-violet-100 text-violet-700",
    "bg": "bg-gradient-to-br from-violet-100 via-fuchsia-50 to-purple-100",
    "preview": "premium-professionnel",
    "image": "/images/lettres/photo_2026-10-16_14-39-32%20(2).jpg"
  },
  {
    "id": "premium-illimite",
    "categories": [
      "premium"
    ],
    "to": "/tarifs",
    "icon": "bi-infinity",
    "chip": "bg-fuchsia-100 text-fuchsia-700",
    "bg": "bg-gradient-to-br from-fuchsia-100 via-pink-50 to-rose-100",
    "preview": "premium-illimite"
  },
  {
    "id": "premium-signature",
    "categories": [
      "premium"
    ],
    "to": "/tarifs",
    "icon": "bi-pen-fill",
    "chip": "bg-amber-100 text-amber-700",
    "bg": "bg-gradient-to-br from-amber-100 via-orange-50 to-yellow-100",
    "preview": "premium-signature"
  }
]
