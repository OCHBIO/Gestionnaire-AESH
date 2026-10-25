import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Catch dynamic chunk load errors during mobile startup/cold-starts and reload once
window.addEventListener('error', (event) => {
  if (
    event.message?.includes('Failed to fetch dynamically imported module') ||
    event.message?.includes('Importing a module script failed')
  ) {
    const hasReloaded = sessionStorage.getItem('pwa_chunk_retry');
    if (!hasReloaded) {
      sessionStorage.setItem('pwa_chunk_retry', 'true');
      window.location.reload();
    }
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Clean up retry flag on successful mount
setTimeout(() => {
  sessionStorage.removeItem('pwa_chunk_retry');
}, 3000);

// Register service worker for PWA installability & offline support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        // Check for updates on every launch
        registration.update();
      })
      .catch((err) => {
        console.log('SW registration note:', err);
      });
  });
}
