import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { applyNav } from './dashboard/PhoneNav'
import { startPrefs } from './live/prefs'
import './ds/dark.css'
import './ds/dark-extra.css'

applyNav()
startPrefs()

if (/[?&]dk=1/.test(location.hash)) document.documentElement.dataset.dk = '1'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
