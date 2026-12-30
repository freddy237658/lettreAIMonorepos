/**
 * Illustrations.tsx — toutes les illustrations SVG du site (dessinées à la main, sans image externe).
 *
 * Pourquoi du SVG et pas des .png ?
 *  - 100 % net sur tous les écrans (zoom, mobile, écrans HD) ;
 *  - quasi aucun poids (quelques Ko) ;
 *  - on peut changer les couleurs avec du code.
 *
 * Palette (alignée sur le thème indigo/violet de LettreAI) :
 *   indigo #4f46e5 · violet #7c3aed · ciel #e0e7ff · peau #f6c9a6 / #c68b59 · papier blanc
 */
import type { SVGProps } from 'react'
import { useLanguage } from '@/context/LanguageContext'

type P = SVGProps<SVGSVGElement>

/** Une petite personne assise, vue de dos 3/4, qui écrit : utilisée dans WriterScene. */
function Person({ x, y, skin, hair, shirt, flip = false }: { x: number; y: number; skin: string; hair: string; shirt: string; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) ${flip ? 'scale(-1 1)' : ''}`}>
      {/* corps */}
      <path d="M-34 70 C-34 38 -18 24 0 24 C18 24 34 38 34 70 Z" fill={shirt} />
      {/* cou + tête */}
      <rect x="-6" y="14" width="12" height="14" rx="5" fill={skin} />
      <circle cx="0" cy="0" r="19" fill={skin} />
      {/* cheveux */}
      <path d="M-20 -2 C-22 -22 -4 -28 8 -24 C20 -22 22 -8 19 0 C14 -8 4 -12 -6 -10 C-12 -9 -17 -6 -20 -2 Z" fill={hair} />
      {/* bras qui écrit */}
      <path d="M14 40 C30 44 40 54 50 62" stroke={shirt} strokeWidth="13" strokeLinecap="round" fill="none" />
      <circle cx="53" cy="64" r="6" fill={skin} />
    </g>
  )
}

/** Scène : personnes qui rédigent leur lettre avec LettreAI (bureau + ordinateur + feuille). */
export function WriterScene(props: P) {
  const { m } = useLanguage()
  return (
    <svg viewBox="0 0 520 380" role="img" aria-label={m.art.writer} {...props}>
      <defs>
        <linearGradient id="ws-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#eef2ff" />
          <stop offset="1" stopColor="#f5f3ff" />
        </linearGradient>
        <linearGradient id="ws-brand" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4f46e5" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <rect width="520" height="380" rx="28" fill="url(#ws-bg)" />
      {/* fenêtre */}
      <rect x="36" y="36" width="120" height="110" rx="10" fill="#fff" opacity=".9" />
      <path d="M96 36v110M36 91h120" stroke="#c7d2fe" strokeWidth="3" />
      <circle cx="128" cy="62" r="10" fill="#fde68a" />
      {/* plante */}
      <rect x="440" y="250" width="36" height="42" rx="8" fill="#a78bfa" />
      <path d="M458 250c-18-30-22-52-10-78 14 18 22 40 10 78zM458 250c14-26 28-38 44-44-4 20-16 36-44 44z" fill="#34d399" />
      {/* bureau */}
      <rect x="40" y="272" width="440" height="14" rx="7" fill="#c7d2fe" />
      <rect x="64" y="286" width="12" height="70" rx="5" fill="#a5b4fc" />
      <rect x="444" y="286" width="12" height="70" rx="5" fill="#a5b4fc" />
      {/* ordinateur */}
      <rect x="250" y="168" width="150" height="100" rx="10" fill="#1e1b4b" />
      <rect x="258" y="176" width="134" height="84" rx="6" fill="#fff" />
      <rect x="268" y="188" width="60" height="7" rx="3.5" fill="url(#ws-brand)" />
      <rect x="268" y="204" width="114" height="5" rx="2.5" fill="#e0e7ff" />
      <rect x="268" y="216" width="104" height="5" rx="2.5" fill="#e0e7ff" />
      <rect x="268" y="228" width="110" height="5" rx="2.5" fill="#e0e7ff" />
      <rect x="268" y="240" width="64" height="5" rx="2.5" fill="#c7d2fe" />
      <rect x="318" y="268" width="14" height="6" fill="#4338ca" />
      {/* feuille posée sur le bureau */}
      <g transform="rotate(-6 150 250)">
        <rect x="100" y="214" width="100" height="62" rx="4" fill="#fff" stroke="#e0e7ff" />
        <rect x="110" y="224" width="40" height="4" rx="2" fill="#a5b4fc" />
        <rect x="110" y="236" width="80" height="3" rx="1.5" fill="#e2e8f0" />
        <rect x="110" y="245" width="76" height="3" rx="1.5" fill="#e2e8f0" />
        <rect x="110" y="254" width="60" height="3" rx="1.5" fill="#e2e8f0" />
      </g>
      {/* personne */}
      <Person x={190} y={170} skin="#c68b59" hair="#2b1d16" shirt="#4f46e5" />
      {/* bulle IA */}
      <g transform="translate(372 86)">
        <rect width="118" height="52" rx="14" fill="#fff" stroke="#c7d2fe" />
        <path d="M22 52l-8 14 20-14z" fill="#fff" stroke="#c7d2fe" />
        <path d="M30 20l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#7c3aed" />
        <rect x="52" y="17" width="52" height="5" rx="2.5" fill="#c7d2fe" />
        <rect x="52" y="29" width="38" height="5" rx="2.5" fill="#e0e7ff" />
      </g>
    </svg>
  )
}

/** Duo : deux personnes qui comparent une lettre terminée (pour la section "lettres propres"). */
export function ReviewScene(props: P) {
  const { m } = useLanguage()
  return (
    <svg viewBox="0 0 520 340" role="img" aria-label={m.art.review} {...props}>
      <rect width="520" height="340" rx="28" fill="#f5f3ff" />
      <ellipse cx="260" cy="312" rx="220" ry="14" fill="#ddd6fe" />
      {/* grande lettre */}
      <g transform="rotate(-3 260 160)">
        <rect x="170" y="40" width="180" height="240" rx="6" fill="#fff" stroke="#e0e7ff" strokeWidth="2" />
        <rect x="190" y="62" width="70" height="7" rx="3.5" fill="#4f46e5" />
        <rect x="190" y="80" width="46" height="4" rx="2" fill="#cbd5e1" />
        <rect x="190" y="110" width="140" height="4" rx="2" fill="#e2e8f0" />
        <rect x="190" y="124" width="130" height="4" rx="2" fill="#e2e8f0" />
        <rect x="190" y="138" width="140" height="4" rx="2" fill="#e2e8f0" />
        <rect x="190" y="152" width="110" height="4" rx="2" fill="#e2e8f0" />
        <rect x="190" y="176" width="140" height="4" rx="2" fill="#e2e8f0" />
        <rect x="190" y="190" width="120" height="4" rx="2" fill="#e2e8f0" />
        <path d="M200 244c12-22 22 10 34-6s14-10 26 2" stroke="#4338ca" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="318" cy="248" r="16" fill="#10b981" />
        <path d="M310 248l6 6 11-12" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <Person x={92} y={170} skin="#f6c9a6" hair="#7c2d12" shirt="#7c3aed" />
      <Person x={430} y={170} skin="#8d5a36" hair="#111827" shirt="#0ea5e9" flip />
    </svg>
  )
}

/** Feuille propre générique (lettre de motivation / demande) — décor de cartes et d'états vides. */
export function CleanLetter({ accent = '#4f46e5', ...props }: P & { accent?: string }) {
  const { m } = useLanguage()
  return (
    <svg viewBox="0 0 200 260" role="img" aria-label={m.art.cleanLetter} {...props}>
      <rect x="6" y="6" width="188" height="248" rx="6" fill="#fff" stroke="#e2e8f0" strokeWidth="2" />
      <rect x="22" y="24" width="64" height="7" rx="3.5" fill={accent} />
      <rect x="22" y="38" width="44" height="4" rx="2" fill="#cbd5e1" />
      <rect x="116" y="24" width="60" height="4" rx="2" fill="#e2e8f0" />
      <rect x="130" y="34" width="46" height="4" rx="2" fill="#e2e8f0" />
      <rect x="22" y="72" width="90" height="5" rx="2.5" fill="#94a3b8" />
      {[96, 110, 124, 138, 152, 174, 188, 202].map((y, i) => (
        <rect key={y} x="22" y={y} width={i % 3 === 2 ? 110 : 156} height="4" rx="2" fill="#e2e8f0" />
      ))}
      <path d="M120 232c10-16 18 8 28-4s12-8 22 2" stroke={accent} strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  )
}

/** Illustration d'étape (1 à 4) : choisir, remplir, générer, télécharger. */
export function StepArt({ step, ...props }: P & { step: 1 | 2 | 3 | 4 }) {
  const { m, f } = useLanguage()
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label={f(m.art.step, { n: step })} {...props}>
      <circle cx="60" cy="60" r="56" fill="#eef2ff" />
      {step === 1 && (
        <g>
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={30 + (i % 2) * 34} y={28 + Math.floor(i / 2) * 34} width="28" height="30" rx="5" fill="#fff" stroke={i === 1 ? '#4f46e5' : '#c7d2fe'} strokeWidth={i === 1 ? 3 : 2} />
          ))}
          <path d="M82 76l14 22 5-9 10-3z" fill="#4f46e5" transform="translate(-14 -10)" />
        </g>
      )}
      {step === 2 && (
        <g>
          <rect x="30" y="22" width="60" height="76" rx="6" fill="#fff" stroke="#c7d2fe" strokeWidth="2" />
          {[34, 52, 70].map((y) => (
            <g key={y}>
              <rect x="38" y={y} width="22" height="4" rx="2" fill="#a5b4fc" />
              <rect x="38" y={y + 8} width="44" height="9" rx="3" fill="#eef2ff" stroke="#c7d2fe" />
            </g>
          ))}
          <path d="M84 86l14-14 6 6-14 14-8 2z" fill="#7c3aed" />
        </g>
      )}
      {step === 3 && (
        <g>
          <rect x="32" y="26" width="56" height="70" rx="6" fill="#fff" stroke="#c7d2fe" strokeWidth="2" />
          {[40, 50, 60, 70].map((y, i) => (
            <rect key={y} x="40" y={y} width={i === 3 ? 26 : 40} height="4" rx="2" fill="#e2e8f0" />
          ))}
          <path d="M86 24l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#7c3aed" />
          <path d="M28 88l2.5 5.5 5.5 2.5-5.5 2.5L28 104l-2.5-5.5L20 96l5.5-2.5z" fill="#4f46e5" />
        </g>
      )}
      {step === 4 && (
        <g>
          <rect x="34" y="22" width="52" height="66" rx="6" fill="#fff" stroke="#c7d2fe" strokeWidth="2" />
          {[34, 44, 54].map((y) => (
            <rect key={y} x="42" y={y} width="36" height="4" rx="2" fill="#e2e8f0" />
          ))}
          <circle cx="82" cy="86" r="17" fill="#4f46e5" />
          <path d="M82 77v14m-7-6 7 7 7-7" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  )
}

/** État vide : « Vous n'avez pas encore de lettre ». */
export function EmptyLetters(props: P) {
  const { m } = useLanguage()
  return (
    <svg viewBox="0 0 240 180" role="img" aria-label={m.art.emptyLetters} {...props}>
      <ellipse cx="120" cy="160" rx="90" ry="9" fill="#e0e7ff" />
      <g transform="rotate(-8 90 90)">
        <rect x="52" y="40" width="80" height="102" rx="6" fill="#fff" stroke="#c7d2fe" strokeWidth="2" />
        <rect x="64" y="56" width="30" height="5" rx="2.5" fill="#c7d2fe" />
        <rect x="64" y="70" width="56" height="4" rx="2" fill="#e2e8f0" />
        <rect x="64" y="82" width="50" height="4" rx="2" fill="#e2e8f0" />
      </g>
      <g transform="rotate(7 150 90)">
        <rect x="108" y="30" width="80" height="102" rx="6" fill="#fff" stroke="#a5b4fc" strokeWidth="2" />
        <rect x="120" y="46" width="30" height="5" rx="2.5" fill="#4f46e5" />
        <rect x="120" y="60" width="56" height="4" rx="2" fill="#e2e8f0" />
        <rect x="120" y="72" width="44" height="4" rx="2" fill="#e2e8f0" />
        <circle cx="168" cy="112" r="14" fill="#7c3aed" />
        <path d="M168 105v14M161 112h14" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  )
}

/** Bandeau pour les pages de connexion / inscription. */
export function AuthArt(props: P) {
  const { m } = useLanguage()
  return (
    <svg viewBox="0 0 320 120" role="img" aria-label={m.art.envelope} {...props}>
      <path d="M0 100c60-30 120-30 160-8s110 14 160-10v38H0z" fill="#eef2ff" />
      <g transform="translate(40 20) rotate(-8)">
        <rect width="64" height="80" rx="5" fill="#fff" stroke="#c7d2fe" strokeWidth="2" />
        <rect x="10" y="12" width="26" height="4" rx="2" fill="#4f46e5" />
        <rect x="10" y="26" width="44" height="3" rx="1.5" fill="#e2e8f0" />
        <rect x="10" y="35" width="40" height="3" rx="1.5" fill="#e2e8f0" />
      </g>
      <g transform="translate(130 36)">
        <rect width="96" height="64" rx="8" fill="#4f46e5" />
        <path d="M4 8l44 32L92 8" stroke="#c7d2fe" strokeWidth="3" fill="none" strokeLinejoin="round" />
      </g>
      <g transform="translate(246 18) rotate(9)">
        <rect width="58" height="76" rx="5" fill="#fff" stroke="#c7d2fe" strokeWidth="2" />
        <rect x="9" y="12" width="22" height="4" rx="2" fill="#7c3aed" />
        <rect x="9" y="26" width="40" height="3" rx="1.5" fill="#e2e8f0" />
        <rect x="9" y="35" width="34" height="3" rx="1.5" fill="#e2e8f0" />
      </g>
    </svg>
  )
}
