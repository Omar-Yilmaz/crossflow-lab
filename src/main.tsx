import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Register offline PWA service worker only on public HTTPS hosts (skip local file:// and desktop virtual host)
if (
  'serviceWorker' in navigator &&
  window.location.protocol === 'https:' &&
  window.location.hostname !== 'crossflow.local'
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Non-fatal if SW registration is restricted
    });
  });
}
