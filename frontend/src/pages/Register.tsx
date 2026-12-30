import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { AuthArt } from '@/components/illustrations/Illustrations'
import { ApiError, errorMessage } from '@/services/api'

export default function Register() {
  const { register } = useAuth()
  const { m } = useLanguage()
  const t = m.auth
  const navigate = useNavigate()
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.firstName || !form.email || !form.password) {
      setError(t.register.required)
      return
    }
    if (form.password.length < 6) {
      setError(t.register.tooShort)
      return
    }
    setError('')
    setLoading(true)
    try {
      await register(form)
      navigate('/app/tableau-de-bord', { replace: true })
    } catch (err) {
      // 422 : ex. « Cet e-mail est déjà utilisé » — message du serveur
      setError(err instanceof ApiError && err.isValidation ? (err.field('email') ?? errorMessage(err)) : errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <AuthArt className="mx-auto mb-4 h-24 w-full max-w-xs" />
      <div className="mb-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
          <i className="bi bi-person-plus-fill text-xl" aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">{t.register.title}</h1>
        <p className="mt-1 text-sm text-slate-500">{t.register.subtitle}</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-200/40">
        {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600">{error}</p>}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">{t.register.firstName}</label>
            <input
              value={form.firstName}
              onChange={(e) => set('firstName', e.target.value)}
              placeholder={t.register.firstName}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">{t.register.lastName}</label>
            <input
              value={form.lastName}
              onChange={(e) => set('lastName', e.target.value)}
              placeholder={t.register.lastName}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">{t.common.email}</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            placeholder={t.common.emailPlaceholder}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">{t.common.password}</label>
          <input
            type="password"
            value={form.password}
            onChange={(e) => set('password', e.target.value)}
            placeholder={t.register.passwordPlaceholder}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <Button type="submit" fullWidth size="lg" disabled={loading}>
          {loading ? t.register.submitting : t.register.submit}
        </Button>

        <p className="text-center text-xs leading-relaxed text-slate-400">
          {t.register.terms}
        </p>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        {t.register.haveAccount}{' '}
        <Link to="/connexion" className="font-semibold text-indigo-600 hover:underline">
          {t.register.logIn}
        </Link>
      </p>
    </div>
  )
}
