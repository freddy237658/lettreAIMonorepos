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
