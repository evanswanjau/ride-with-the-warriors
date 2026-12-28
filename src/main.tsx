import { startSentry } from './sentry'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/fonts.css'
import './kit/fonts27.css'
import './index.css'
import './styles/pages.css'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import { AuthProvider } from './context/AuthContext'
import { startAnalytics } from './analytics'
import { captureInstallPrompt, registerServiceWorker } from './portal/install'

captureInstallPrompt()
registerServiceWorker()

startSentry()
startAnalytics()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
