/**
 * api.ts — Le client HTTP unique de LettreAI.
 *
 * RÔLE : toutes les pages parlent à Laravel EXCLUSIVEMENT via ce fichier.
 * Il s'occupe de 4 choses pour que les pages n'aient pas à y penser :
 *   1. l'URL de base de l'API (variable VITE_API_URL du fichier .env) ;
 *   2. le jeton Sanctum (stocké dans localStorage) envoyé en "Authorization: Bearer" ;
 *   3. la conversion des erreurs HTTP en une classe ApiError facile à tester ;
 *   4. le cas "session expirée" (401) : on vide le jeton et on prévient l'application.
 */

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') || 'http://localhost:8000/api'
const TOKEN_KEY = 'lettreai:token'

/* ----------------------------- Jeton ----------------------------- */

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* stockage indisponible : on ignore */
  }
}

/* ----------------------------- Erreurs ----------------------------- */

/**
 * Erreur levée pour toute réponse non-2xx.
 *  - status : code HTTP (401, 402, 403, 422, 429, 503…)
 *  - code   : code métier renvoyé par Laravel quand il existe
 *             ("insufficient_credits", "premium_required", "ai_unavailable"…)
 *  - errors : erreurs de validation par champ (422) — { email: ["Identifiants incorrects."] }
 */
export class ApiError extends Error {
  status: number
  code?: string
  errors: Record<string, string[]>
  constructor(status: number, message: string, code?: string, errors: Record<string, string[]> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.errors = errors
  }
  /** Première erreur d'un champ, ou undefined. */
  field(name: string): string | undefined {
    return this.errors[name]?.[0]
  }
  get isInsufficientCredits() {
    return this.status === 402
  }
  get isPremiumRequired() {
    return this.status === 403 && this.code === 'premium_required'
  }
  get isValidation() {
    return this.status === 422
  }
}

/** Message lisible à afficher à l'utilisateur, quel que soit le type d'erreur. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 0) return "Impossible de joindre le serveur. Vérifiez votre connexion et que l'API est démarrée."
    if (err.status === 429) return 'Trop de requêtes. Patientez quelques secondes puis réessayez.'
    if (err.status === 402) return "Vous n'avez plus assez de crédits."
    if (err.status === 503 && err.code === 'ai_unavailable') return "L'assistant IA est momentanément indisponible. Réessayez dans un instant."
    if (err.status >= 500) return 'Erreur du serveur. Réessayez dans un instant.'
    // 422 : on affiche la première erreur de champ, sinon le message général
    const first = Object.values(err.errors)[0]?.[0]
    return first || err.message
  }
  return err instanceof Error ? err.message : 'Une erreur est survenue.'
}

/* --------------- Événement "session expirée" (401) --------------- */

type Listener = () => void
const unauthorizedListeners = new Set<Listener>()
/** AuthContext s'abonne ici pour déconnecter proprement quand le jeton n'est plus valide. */
export function onUnauthorized(fn: Listener) {
  unauthorizedListeners.add(fn)
  return () => unauthorizedListeners.delete(fn)
}

/* ----------------------------- Requête ----------------------------- */

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  query?: Record<string, string | number | boolean | undefined | null>
  headers?: Record<string, string>
  /** true = la réponse est un fichier (PDF) → on retourne un Blob */
  blob?: boolean
  /** true = ne pas déclencher la déconnexion automatique sur 401 (ex. page de connexion) */
  skipAuthRedirect?: boolean
}

function buildUrl(path: string, query?: RequestOptions['query']) {
  const url = new URL(BASE_URL + (path.startsWith('/') ? path : '/' + path), window.location.origin)
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
    }
  }
  return url.toString()
}

export async function request<T = unknown>(path: string, opts: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', 'Accept-Language': document.documentElement.lang || 'fr', ...opts.headers }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let body: BodyInit | undefined
  if (opts.body instanceof FormData) {
    body = opts.body // le navigateur ajoute lui-même le Content-Type multipart
  } else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(opts.body)
  }

  let res: Response
  try {
    res = await fetch(buildUrl(path, opts.query), { method: opts.method ?? 'GET', headers, body })
  } catch {
    throw new ApiError(0, 'Réseau indisponible')
  }

  if (!res.ok) {
    let payload: { message?: string; code?: string; error?: string; errors?: Record<string, string[]> } = {}
    try {
      payload = await res.json()
    } catch {
      /* corps vide ou non-JSON */
    }
    if (res.status === 401 && !opts.skipAuthRedirect) {
      setToken(null)
      unauthorizedListeners.forEach((fn) => fn())
    }
    throw new ApiError(
      res.status,
      payload.message || `Erreur ${res.status}`,
      payload.code ?? payload.error,
      payload.errors ?? {},
    )
  }

  if (opts.blob) return (await res.blob()) as T
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

/* ----------------------------- Raccourcis ----------------------------- */

export const api = {
  get: <T>(path: string, query?: RequestOptions['query']) => request<T>(path, { query }),
  post: <T>(path: string, body?: unknown, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...opts, method: 'POST', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  blob: (path: string, query?: RequestOptions['query']) => request<Blob>(path, { query, blob: true }),
}

/** Les ressources Laravel renvoient { data: ... } : on déballe si besoin. */
export function unwrap<T>(payload: unknown): T {
  // Attention : une lettre contient elle-même un champ « data » (réponses du formulaire). Une ressource
  // sans enveloppe a un « id » à la racine ; dans ce cas il ne faut surtout PAS la « déballer ».
  if (payload && typeof payload === 'object' && 'data' in (payload as object) && !('id' in (payload as object))) {
    return (payload as { data: T }).data
  }
  return payload as T
}

/** Pagination Laravel : { data: [...], meta: { current_page, last_page, total } } */
export interface Page<T> {
  items: T[]
  page: number
  lastPage: number
  total: number
  /** champs supplémentaires renvoyés avec la page (ex. "summary" des paiements admin) */
  extra: Record<string, unknown>
}

export async function paginated<T>(path: string, query?: Record<string, string | number | undefined>): Promise<Page<T>> {
  const raw = await api.get<{ data: T[]; meta?: { current_page: number; last_page: number; total: number } } & Record<string, unknown>>(path, query)
  const { data, meta, links: _links, ...extra } = raw as Record<string, unknown> & { data: T[]; meta?: { current_page: number; last_page: number; total: number } }
  void _links
  return { items: data ?? [], page: meta?.current_page ?? 1, lastPage: meta?.last_page ?? 1, total: meta?.total ?? (data?.length ?? 0), extra }
}
