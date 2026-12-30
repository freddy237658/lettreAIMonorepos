import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useNotifications } from '@/context/NotificationContext'
import { useLanguage } from '@/context/LanguageContext'
import { NOTIF_ICONS, timeAgo } from '@/components/layout/NotificationsPanel'
import { EmptyState } from '@/components/ui/Primitives'

export default function Notifications() {
  const { notifications, unreadCount, loading, markRead, markAllRead, remove } = useNotifications()
  const { m, f, locale } = useLanguage()
  const t = m.notificationsPage
  const [onlyUnread, setOnlyUnread] = useState(false)
  const navigate = useNavigate()
  const shown = onlyUnread ? notifications.filter((n) => !n.read) : notifications

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{m.app.notifications.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{unreadCount > 0 ? f(unreadCount > 1 ? t.unreadMany : t.unread, { n: unreadCount }) : t.allUpToDate}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-semibold">
            {([[false, t.all], [true, t.onlyUnread]] as const).map(([v, l]) => (
              <button key={l} type="button" onClick={() => setOnlyUnread(v)} aria-pressed={onlyUnread === v} className={`rounded-lg px-3 py-1.5 ${onlyUnread === v ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
                {l}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => void markAllRead()} disabled={unreadCount === 0} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 disabled:text-slate-300 disabled:hover:bg-white">
            {t.markAll}
          </button>
        </div>
      </div>

      <div className="mt-5 space-y-2">
        {loading && notifications.length === 0 && <p className="py-10 text-center text-sm text-slate-400">{t.loading}</p>}
        {!loading && shown.length === 0 && (
          <div className="rounded-2xl border border-slate-100 bg-white py-10">
            <EmptyState icon="bi-bell" title={onlyUnread ? t.noneUnread : t.none} />
          </div>
        )}
        {shown.map((n) => (
          <div key={n.id} className={`flex items-start gap-3 rounded-2xl border bg-white p-4 ${n.read ? 'border-slate-100' : 'border-indigo-100 bg-indigo-50/40'}`}>
            <i className={`bi ${NOTIF_ICONS[n.type]} mt-0.5 text-lg`} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{n.title}</p>
              <p className="mt-0.5 text-sm text-slate-500">{n.text}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                <span className="text-slate-400">{timeAgo(n.createdAt, locale)}</span>
                {n.link && (
                  <button type="button" onClick={() => { void markRead(n.id); navigate(n.link as string) }} className="font-semibold text-indigo-600 hover:underline">
                    {t.open}
                  </button>
                )}
                {!n.read && (
                  <button type="button" onClick={() => void markRead(n.id)} className="font-medium text-slate-500 hover:text-slate-800">
                    {t.markRead}
                  </button>
                )}
              </div>
            </div>
            <button type="button" onClick={() => void remove(n.id)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500" aria-label={t.delete}>
              <i className="bi bi-trash3" aria-hidden />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
