import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { AuthArt } from '@/components/illustrations/Illustrations'
import { errorMessage } from '@/services/api'

export default function Login() {
  const { login } = useAuth()
  const { m } = useLanguage()
  const t = m.auth
  const navigate = useNavigate()
  const location = useLocation() as { state?: { from?: string } }
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!email || !password) {
      setError(t.login.missing)
      return
    }
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate(location.state?.from || '/app/tableau-de-bord', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <AuthArt className="mx-auto mb-4 h-24 w-full max-w-xs" />
      <div className="mb-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
          <i className="bi bi-envelope-paper-fill text-xl" aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">{t.login.title}</h1>
        <p className="mt-1 text-sm text-slate-500">{t.login.subtitle}</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-200/40">
        {error && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600">{error}</p>
        )}

        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
            {t.common.email}
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.common.emailPlaceholder}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              {t.common.password}
            </label>
            <Link to="/mot-de-passe-oublie" className="text-xs font-medium text-indigo-600 hover:underline">
              {t.login.forgot}
            </Link>
          </div>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-400"
          />
          {t.login.remember}
        </label>

        <Button type="submit" fullWidth size="lg" disabled={loading}>
          {loading ? t.login.submitting : t.login.submit}
        </Button>

      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        {t.login.noAccount}{' '}
        <Link to="/inscription" className="font-semibold text-indigo-600 hover:underline">
          {t.login.signUp}
        </Link>
      </p>
    </div>
  )
}
