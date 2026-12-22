import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { migrateLegacyParentCredentials } from './lib/demo-store'
import './index.css'

const container = document.getElementById("root");
if (!container) {
  throw new Error("Root container not found");
}

const root = createRoot(container);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

void migrateLegacyParentCredentials();

// Service worker registration lives in the bundle (not inline HTML) so the
// strict script-src 'self' CSP does not kill it. PRODUCTION ONLY: in dev the
// worker's cache-first strategy freezes vite's unhashed module URLs forever —
// every code change becomes invisible behind stale cached modules — and Chrome
// reproducibly wedges the worker in script-streaming startup, hanging or
// blanking navigations while the dev server answers in milliseconds (surfaced
// by the browser-driven verification lane). Worse, the staleness made writes
// appear to vanish: read surfaces ran cached code from before the attendance
// store merge existed. In dev we actively unregister any stale worker and
// purge its caches so recovery is automatic.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    if (import.meta.env.DEV) {
      navigator.serviceWorker.getRegistrations()
        .then((registrations) => Promise.all(registrations.map((r) => r.unregister())))
        .then(() => (window.caches ? caches.keys() : Promise.resolve([])))
        .then((names) => Promise.all(names.map((name) => caches.delete(name))))
        .catch(() => {});
      return;
    }
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                console.log('New content available, please refresh');
              }
            });
          }
        });
      })
      .catch(() => {});
  });
}
