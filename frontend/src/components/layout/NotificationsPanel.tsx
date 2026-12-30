import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useNotifications } from '@/context/NotificationContext'
import { EmptyState } from '@/components/ui/Primitives'

export const NOTIF_ICONS: Record<string, string> = {
  success: 'bi-check-circle-fill text-emerald-500',
  payment: 'bi-credit-card-fill text-indigo-500',
  info: 'bi-info-circle-fill text-sky-500',
  security: 'bi-shield-fill-exclamation text-amber-500',
  template: 'bi-stars text-violet-500',
}

export function timeAgo(iso: string) {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000)
  if (minutes < 1) return "à l'instant"
  if (minutes < 60) return `il y a ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `il y a ${hours} h`
  return `il y a ${Math.floor(hours / 24)} j`
}

export function NotificationsPanel({ onClose }: { onClose: () => void }) {
  const { notifications, unreadCount, markAllRead, markRead } = useNotifications()
  const navigate = useNavigate()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [onClose])

  const open = (id: string, link?: string | null) => {
    void markRead(id)
    if (link) {
      onClose()
      navigate(link)
    }
  }

  return (
    <div ref={ref} className="absolute right-0 top-12 z-40 w-[22rem] max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-100 bg-white p-2 shadow-xl shadow-slate-200/60">
      <div className="flex items-center justify-between px-3 py-2">
        <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
        <button type="button" onClick={() => void markAllRead()} disabled={unreadCount === 0} className="text-xs font-medium text-indigo-600 hover:underline disabled:cursor-default disabled:text-slate-300 disabled:no-underline">
          Tout marquer comme lu
        </button>
      </div>
      <div className="max-h-80 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="px-3 py-6">
            <EmptyState icon="bi-bell" title="Aucune notification" />
          </div>
        ) : (
          notifications.slice(0, 8).map((n) => (
            <button key={n.id} type="button" onClick={() => open(n.id, n.link)} className={`flex w-full gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50 ${!n.read ? 'bg-indigo-50/60' : ''}`}>
              <i className={`bi ${NOTIF_ICONS[n.type]} mt-0.5 text-base`} aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-slate-900">{n.title}</span>
                <span className="block text-xs text-slate-500">{n.text}</span>
                <span className="mt-1 block text-[11px] text-slate-400">{timeAgo(n.createdAt)}</span>
              </span>
              {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500" aria-label="Non lue" />}
            </button>
          ))
        )}
      </div>
      <Link to="/app/notifications" onClick={onClose} className="mt-1 block rounded-xl py-2 text-center text-xs font-semibold text-indigo-600 hover:bg-indigo-50">
        Voir toutes les notifications
      </Link>
    </div>
  )
}
