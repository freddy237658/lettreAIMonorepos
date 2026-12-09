/**
 * LetterContext — lettres, favoris et notifications de l'utilisateur connecté.
 *
 * Lettres et favoris viennent de l'API (GET /letters, GET /favorites) et chaque action
 * (créer, modifier, dupliquer, supprimer, mettre en favori) appelle le serveur.
 * Les notifications restent locales pour l'instant (module Notifications du backend = module 9).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { AppNotification, Letter, LetterVersion, PaperStyle, Tone } from '@/types'
import { api, unwrap } from '@/services/api'
import { readStore, writeStore, uid } from '@/services/storage'
import { useAuth } from '@/context/AuthContext'

export const DEFAULT_STYLE: PaperStyle = { fontFamily: 'sans', fontSize: 15, lineHeight: 1.6, margin: 'normal', signature: true }

interface ApiLetter {
  id: string
  templateId: string
  title: string
  data: Record<string, string> | null
  tone: Tone
  content: string
  style: Partial<PaperStyle> | null
  createdAt: string
  updatedAt: string
  versions?: LetterVersion[]
}

export function mapLetter(l: ApiLetter): Letter {
  return {
    id: String(l.id),
    templateId: l.templateId,
    title: l.title,
    data: l.data ?? {},
    tone: l.tone ?? 'professionnel',
    content: l.content ?? '',
    style: { ...DEFAULT_STYLE, ...(l.style ?? {}) },
    versions: l.versions ?? [],
    createdAt: l.createdAt,
    updatedAt: l.updatedAt,
  }
}

export interface NewLetterInput {
  templateId: string
  title: string
  data: Record<string, string>
  tone: Tone
  content: string
  style: PaperStyle
}

interface LetterContextValue {
  letters: Letter[]
  lettersLoading: boolean
  favorites: string[]
  notifications: AppNotification[]
  reloadLetters: () => Promise<void>
  createLetter: (input: NewLetterInput) => Promise<Letter>
  fetchLetter: (id: string) => Promise<Letter>
  updateLetter: (id: string, patch: Partial<Pick<Letter, 'title' | 'content' | 'style'>>) => Promise<Letter>
  deleteLetter: (id: string) => Promise<void>
  duplicateLetter: (id: string) => Promise<Letter>
  toggleFavorite: (templateId: string) => Promise<void>
  isFavorite: (templateId: string) => boolean
  pushNotification: (n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => void
  markAllNotificationsRead: () => void
}

const LetterContext = createContext<LetterContextValue | null>(null)

const SEED_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'seed-1',
    type: 'info',
    title: 'Bienvenue sur LettreAI',
    text: 'Choisissez un modèle, remplissez le formulaire et laissez l’IA rédiger votre lettre.',
    createdAt: new Date().toISOString(),
    read: false,
  },
]

export function LetterProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id
  const [letters, setLetters] = useState<Letter[]>([])
  const [lettersLoading, setLettersLoading] = useState(false)
  const [favorites, setFavorites] = useState<string[]>([])
  const [notifications, setNotifications] = useState<AppNotification[]>(() => readStore('notifications', SEED_NOTIFICATIONS))

  useEffect(() => writeStore('notifications', notifications), [notifications])

  const reloadLetters = useCallback(async () => {
    setLettersLoading(true)
    try {
      const raw = unwrap<ApiLetter[]>(await api.get('/letters'))
      setLetters(raw.map(mapLetter))
    } finally {
      setLettersLoading(false)
    }
  }, [])

  // À chaque changement d'utilisateur : on recharge SES lettres et SES favoris (et on vide à la déconnexion).
  useEffect(() => {
    if (!userId) {
      setLetters([])
      setFavorites([])
      return
    }
    reloadLetters().catch(() => {})
    api
      .get<unknown>('/favorites')
      .then((r) => setFavorites(unwrap<{ id: string }[]>(r).map((t) => t.id)))
      .catch(() => {})
  }, [userId, reloadLetters])

  const pushNotification = useCallback((n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => {
    setNotifications((prev) => [{ ...n, id: uid('notif'), createdAt: new Date().toISOString(), read: false }, ...prev].slice(0, 30))
  }, [])

  const createLetter = useCallback(
    async (input: NewLetterInput) => {
      const res = await api.post<unknown>('/letters', {
        template_id: input.templateId,
        title: input.title,
        data: input.data,
        tone: input.tone,
        content: input.content,
        style: input.style,
      })
      const letter = mapLetter(unwrap<ApiLetter>(res))
      setLetters((prev) => [letter, ...prev])
      pushNotification({ type: 'success', title: 'Lettre terminée', text: `« ${letter.title} » a été générée avec succès.` })
      return letter
    },
    [pushNotification],
  )

  const fetchLetter = useCallback(async (id: string) => mapLetter(unwrap<ApiLetter>(await api.get(`/letters/${id}`))), [])

  const updateLetter = useCallback(async (id: string, patch: Partial<Pick<Letter, 'title' | 'content' | 'style'>>) => {
    const res = await api.put<unknown>(`/letters/${id}`, patch)
    const letter = mapLetter(unwrap<ApiLetter>(res))
    setLetters((prev) => prev.map((l) => (l.id === letter.id ? { ...l, ...letter } : l)))
    return letter
  }, [])

  const deleteLetter = useCallback(async (id: string) => {
    await api.delete(`/letters/${id}`)
    setLetters((prev) => prev.filter((l) => l.id !== id))
  }, [])

  const duplicateLetter = useCallback(async (id: string) => {
    const letter = mapLetter(unwrap<ApiLetter>(await api.post(`/letters/${id}/duplicate`)))
    setLetters((prev) => [letter, ...prev])
    return letter
  }, [])

  const toggleFavorite = useCallback(async (templateId: string) => {
    const res = await api.post<{ favorited: boolean }>(`/templates/${templateId}/favorite`)
    setFavorites((prev) => (res.favorited ? [...new Set([...prev, templateId])] : prev.filter((id) => id !== templateId)))
  }, [])

  const value = useMemo<LetterContextValue>(
    () => ({
      letters,
      lettersLoading,
      favorites,
      notifications,
      reloadLetters,
      createLetter,
      fetchLetter,
      updateLetter,
      deleteLetter,
      duplicateLetter,
      toggleFavorite,
      isFavorite: (id: string) => favorites.includes(id),
      pushNotification,
      markAllNotificationsRead: () => setNotifications((prev) => prev.map((n) => ({ ...n, read: true }))),
    }),
    [letters, lettersLoading, favorites, notifications, reloadLetters, createLetter, fetchLetter, updateLetter, deleteLetter, duplicateLetter, toggleFavorite, pushNotification],
  )

  return <LetterContext.Provider value={value}>{children}</LetterContext.Provider>
}

export function useLetters() {
  const ctx = useContext(LetterContext)
  if (!ctx) throw new Error('useLetters must be used within LetterProvider')
  return ctx
}
