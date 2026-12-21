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
// strict script-src 'self' CSP does not kill it.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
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
