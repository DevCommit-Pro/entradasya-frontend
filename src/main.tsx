import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Fuentes locales (se empaquetan con la app, sin pedirlas a internet)
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/figtree'
import './index.css'

import App from './app/App'
import { env } from './config/env'

async function bootstrap() {
  // Con VITE_USE_MOCKS=true, MSW responde la API desde el navegador.
  if (env.useMocks) {
    const [{ startMocks }, { applyDemoLogin }] = await Promise.all([
      import('./mocks/browser'),
      import('./mocks/demo-login'),
    ])
    await startMocks()
    applyDemoLogin()
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void bootstrap()
