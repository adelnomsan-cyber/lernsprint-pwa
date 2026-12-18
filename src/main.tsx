import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import { markNeedRefresh } from './lib/swUpdate';
import './styles/global.css';

const container = document.getElementById('root');
if (!container) throw new Error('Root container missing in index.html');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// The service worker is only registered in a production build (vite-plugin-pwa).
// It never reloads the page on its own; UpdatePrompt asks the user first (LS-04).
const updateServiceWorker = registerSW({
  immediate: true,
  onNeedRefresh() {
    markNeedRefresh((reloadPage?: boolean) => updateServiceWorker(reloadPage));
  },
  onRegisterError(error: unknown) {
    console.warn('LernSprint: service worker registration failed', error);
  },
});
