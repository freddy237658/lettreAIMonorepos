/**
 * ResetPassword — page ouverte depuis le lien reçu par e-mail :
 *   /reinitialiser-mot-de-passe?token=XXXX&email=vous@exemple.com
 * (ce lien est fabriqué par AppServiceProvider côté Laravel).
 * On envoie token + email + nouveau mot de passe à POST /auth/reset-password.
 */
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { api, errorMessage } from '@/services/api'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') ?? ''
  const email = params.get('email') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const invalidLink = !token || !email

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (password.length < 6) return setError('Le mot de passe doit contenir au moins 6 caractères.')
    if (password !== confirm) return setError('Les deux mots de passe ne correspondent pas.')
    setError('')
    setLoading(true)
    try {
      await api.post(
        '/auth/reset-password',
        { token, email, password, password_confirmation: confirm },
        { skipAuthRedirect: true },
      )
      setDone(true)
      setTimeout(() => navigate('/connexion', { replace: true }), 2500)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const input =
    'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100'

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="mb-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
          <i className="bi bi-shield-lock-fill text-xl" aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">Nouveau mot de passe</h1>
        <p className="mt-1 text-sm text-slate-500">Choisissez un nouveau mot de passe pour {email || 'votre compte'}.</p>
      </div>

      <div className="rounded-2xl border border-slate-100 bg-white p-6">
        {invalidLink ? (
          <p className="rounded-xl bg-rose-50 px-3 py-3 text-sm font-medium text-rose-600">
            Ce lien est incomplet ou invalide. Demandez-en un nouveau depuis « Mot de passe oublié ».
          </p>
        ) : done ? (
          <p className="rounded-xl bg-emerald-50 px-3 py-3 text-sm font-medium text-emerald-700">
            <i className="bi bi-check-circle-fill mr-1" aria-hidden /> Mot de passe modifié. Redirection vers la connexion…
          </p>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600">{error}</p>}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Nouveau mot de passe</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Confirmer le mot de passe</label>
              <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} />
            </div>
            <Button type="submit" fullWidth size="lg" disabled={loading}>
              {loading ? 'Enregistrement…' : 'Enregistrer le mot de passe'}
            </Button>
          </form>
        )}
      </div>

      <p className="mt-6 text-center text-sm text-slate-500">
        <Link to="/connexion" className="font-semibold text-indigo-600 hover:underline">
          ← Retour à la connexion
        </Link>
      </p>
    </div>
  )
}
