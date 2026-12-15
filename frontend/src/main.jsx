import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { initOfflineSync } from './services/offlineSync'

// Le Service Worker (Workbox) est enregistré par <PwaPrompt /> ; ce module
// relaie ses messages : saisies en attente, synchronisation à la reconnexion.
initOfflineSync();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
