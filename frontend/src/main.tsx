import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from '@/context/AuthContext'
import { NotificationProvider } from '@/context/NotificationContext'
import { LetterProvider } from '@/context/LetterContext'
import { CatalogProvider } from '@/context/CatalogContext'
import { LanguageProvider } from '@/context/LanguageContext'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import './index.css'

/**
 * Nettoyage des « service workers » et caches hérités.
 * LettreAI n'en utilise aucun. Mais un service worker laissé par une autre application servie sur le même
 * domaine (ex. une PWA) peut intercepter nos requêtes et produire des erreurs « Failed to fetch » ou des
 * pages blanches, seulement dans le navigateur concerné. On les supprime ; si on en a trouvé, on recharge une fois.
 */
async function removeStaleWorkers() {
  try {
    if (!('serviceWorker' in navigator)) return
    const registrations = await navigator.serviceWorker.getRegistrations()
    await Promise.all(registrations.map((r) => r.unregister()))
    if ('caches' in window) await Promise.all((await caches.keys()).map((k) => caches.delete(k)))
    if (registrations.length > 0 && !sessionStorage.getItem('lettreai:sw-cleaned')) {
      sessionStorage.setItem('lettreai:sw-cleaned', '1')
      window.location.reload()
    }
  } catch {
    /* sans importance : le nettoyage est une aide, pas une obligation */
  }
}
void removeStaleWorkers()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
    <BrowserRouter>
      <AuthProvider>
        <LanguageProvider>
          <CatalogProvider>
            <NotificationProvider>
              <LetterProvider>
                <App />
              </LetterProvider>
            </NotificationProvider>
          </CatalogProvider>
        </LanguageProvider>
      </AuthProvider>
    </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
