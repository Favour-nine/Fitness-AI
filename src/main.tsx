import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './styles.css';

// Installs the service worker so the app works offline and can be added to the home screen.
if ('serviceWorker' in navigator && !window.location.protocol.startsWith('capacitor')) registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
