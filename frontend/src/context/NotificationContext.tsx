/**
 * NotificationContext — la cloche de l'utilisateur connecté (module 9).
 *
 * Source de vérité = le serveur (GET /notifications). On interroge le serveur toutes les 60 s tant
 * que l'onglet est visible, et dès que l'utilisateur revient sur l'onglet. Les actions (lu, tout lu,
 * supprimer) sont « optimistes » : l'écran change tout de suite, puis on annule si le serveur refuse.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AppNotification } from '@/types'
import { api, unwrap } from '@/services/api'
import { useAuth } from '@/context/AuthContext'

interface NotificationContextValue {
  notifications: AppNotification[]
  unreadCount: number
  loading: boolean
  refresh: () => Promise<void>
  markRead: (id: string) => Promise<void>
  markAllRead: () => Promise<void>
  remove: (id: string) => Promise<void>
}

const NotificationContext = createContext<NotificationContextValue | null>(null)
const POLL_MS = 60_000

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const alive = useRef(true)

  const refresh = useCallback(async () => {
    if (!userId) return
    try {
      const res = await api.get<{ data: AppNotification[]; unreadCount: number }>('/notifications', { per_page: 30 })
      if (!alive.current) return
      setNotifications(unwrap<AppNotification[]>(res))
      setUnreadCount(res.unreadCount ?? 0)
    } catch {
      /* hors-ligne ou session expirée : on garde l'état précédent, la cloche n'est pas critique */
    }
  }, [userId])

  useEffect(() => {
    alive.current = true
    if (!userId) {
      setNotifications([])
      setUnreadCount(0)
      return
    }
    setLoading(true)
    void refresh().finally(() => alive.current && setLoading(false))

    const tick = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    const timer = window.setInterval(tick, POLL_MS)
    document.addEventListener('visibilitychange', tick)
    return () => {
      alive.current = false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [userId, refresh])

  const markRead = useCallback(
    async (id: string) => {
      const target = notifications.find((n) => n.id === id)
      if (!target || target.read) return
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
      setUnreadCount((c) => Math.max(0, c - 1))
      try {
        await api.post(`/notifications/${id}/read`)
      } catch {
        void refresh()
      }
    },
    [notifications, refresh],
  )

  const markAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    setUnreadCount(0)
    try {
      await api.post('/notifications/read-all')
    } catch {
      void refresh()
    }
  }, [refresh])

  const remove = useCallback(
    async (id: string) => {
      const target = notifications.find((n) => n.id === id)
      setNotifications((prev) => prev.filter((n) => n.id !== id))
      if (target && !target.read) setUnreadCount((c) => Math.max(0, c - 1))
      try {
        await api.delete(`/notifications/${id}`)
      } catch {
        void refresh()
      }
    },
    [notifications, refresh],
  )

  const value = useMemo(() => ({ notifications, unreadCount, loading, refresh, markRead, markAllRead, remove }), [notifications, unreadCount, loading, refresh, markRead, markAllRead, remove])
  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext)
  if (!ctx) throw new Error('useNotifications doit être utilisé dans <NotificationProvider>')
  return ctx
}
