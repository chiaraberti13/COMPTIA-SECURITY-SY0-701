import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {LanguageProvider} from './i18n';
import './index.css';
import './identity.css';
import './ecosystem-layout.css';
import {migrateStorage} from './storage';
import {initTheme} from './ds';

// Upgrade progress saved by an older version before any component reads it.
migrateStorage();
// Theme: saved choice, else Light (public/ds-theme-init.js already did the first paint).
initTheme();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>,
);
