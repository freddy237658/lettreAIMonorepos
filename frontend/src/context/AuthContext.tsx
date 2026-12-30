/**
 * AuthContext — l'état "qui est connecté ?" pour toute l'application.
 *
 * AVANT (prototype) : tout était simulé dans localStorage.
 * MAINTENANT       : la source de vérité est Laravel.
 *   - login/register  → POST /auth/login | /auth/register  (réponse : { user, token })
 *   - le jeton est gardé dans localStorage (via services/api.ts)
 *   - au démarrage, si un jeton existe, on appelle GET /user pour retrouver l'utilisateur
 *   - crédits et formule viennent de GET /subscription
 *
 * Les composants existants continuent d'utiliser les mêmes noms
 * (user, credits, plan, isAdmin, logout…) : on n'a pas à les réécrire.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { PlanId, User } from '@/types'
import { api, getToken, onUnauthorized, setToken, unwrap } from '@/services/api'

interface RegisterInput {
  firstName: string
  lastName: string
  email: string
  password: string
}

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  /** true tant qu'on vérifie le jeton au démarrage (évite un faux "déconnecté" au rafraîchissement) */
  loading: boolean
  isAdmin: boolean
  /** Infinity = illimité */
  credits: number
  plan: PlanId
  /** Accès aux modèles premium sans payer : formule payante OU administrateur (le serveur applique la même règle). */
  hasPremium: boolean
  login: (email: string, password: string) => Promise<User>
  loginAsAdmin: (email: string, password: string) => Promise<User>
  register: (input: RegisterInput) => Promise<User>
  logout: () => Promise<void>
  updateProfile: (patch: Partial<User>) => Promise<void>
  /** Recharge utilisateur + crédits + formule depuis l'API (à appeler après une génération IA ou un paiement) */
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

interface SubscriptionState {
  plan?: { id?: string; code?: string }
  credits?: { balance: number | null; unlimited?: boolean }
}

function toPlanId(code?: string): PlanId {
  return code === 'premium' || code === 'entreprise' ? code : 'gratuit'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [plan, setPlanState] = useState<PlanId>('gratuit')
  const [credits, setCredits] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(() => !!getToken())

  /** Récupère formule + crédits. Silencieux en cas d'échec (l'utilisateur reste connecté). */
  const loadBilling = useCallback(async () => {
    try {
      const state = unwrap<SubscriptionState>(await api.get('/subscription'))
      setPlanState(toPlanId(state.plan?.id ?? state.plan?.code))
      const unlimited = state.credits?.unlimited || state.credits?.balance == null
      setCredits(unlimited ? Infinity : (state.credits?.balance ?? 0))
    } catch {
      /* on garde les valeurs précédentes */
    }
  }, [])

  const refresh = useCallback(async () => {
    const me = unwrap<User>(await api.get('/user'))
    setUser(me)
    await loadBilling()
  }, [loadBilling])

  // Au démarrage : jeton présent → on retrouve l'utilisateur.
  useEffect(() => {
    if (!getToken()) return
    refresh()
      .catch(() => setToken(null)) // jeton invalide/expiré
      .finally(() => setLoading(false))
  }, [refresh])

  // Une réponse 401 n'importe où dans l'app = session terminée.
  useEffect(() => {
    // onUnauthorized renvoie la fonction de désabonnement ; on l'encapsule pour React.
    const off = onUnauthorized(() => {
        setUser(null)
        setPlanState('gratuit')
        setCredits(0)
    })
    return () => {
      off()
    }
  }, [])

  async function startSession(payload: { user: User; token: string }) {
    setToken(payload.token)
    setUser(payload.user)
    await loadBilling()
    return payload.user
  }

  async function login(email: string, password: string) {
    const res = await api.post<{ user: User; token: string }>('/auth/login', { email, password }, { skipAuthRedirect: true })
    return startSession(res)
  }

  async function loginAsAdmin(email: string, password: string) {
    const u = await login(email, password)
    if (u.role !== 'admin') {
      await logout()
      throw new Error("Ce compte n'a pas les droits administrateur.")
    }
    return u
  }

  async function register(input: RegisterInput) {
    const res = await api.post<{ user: User; token: string }>(
      '/auth/register',
      {
        first_name: input.firstName,
        last_name: input.lastName,
        email: input.email,
        password: input.password,
        password_confirmation: input.password,
      },
      { skipAuthRedirect: true },
    )
    return startSession(res)
  }

  async function logout() {
    try {
      await api.post('/auth/logout', undefined, { skipAuthRedirect: true })
    } catch {
      /* même si le serveur est injoignable, on déconnecte localement */
    }
    setToken(null)
    setUser(null)
    setPlanState('gratuit')
    setCredits(0)
  }

  async function updateProfile(patch: Partial<User>) {
    // Le frontend dit lastName ; l'API attend "name" pour le nom de famille.
    const merged = { ...user, ...patch } as User
    const res = await api.put<unknown>('/user/profile', {
      first_name: merged.firstName,
      name: merged.lastName,
      phone: merged.phone,
      city: merged.city,
      country: merged.country,
      profession: merged.profession,
      institution: merged.institution,
    })
    setUser(unwrap<User>(res))
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: !!user,
      loading,
      isAdmin: user?.role === 'admin',
      // Un administrateur a tous les modèles et des générations illimitées, quelle que soit sa « formule ».
      credits: user?.role === 'admin' ? Infinity : credits,
      plan,
      hasPremium: user?.role === 'admin' || plan !== 'gratuit',
      login,
      loginAsAdmin,
      register,
      logout,
      updateProfile,
      refresh,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, loading, credits, plan, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
