import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import App from './App.jsx';
import { applyTheme, currentTheme } from './theme.js';

applyTheme(currentTheme());
import { startAutoUpdate } from '../../src/lib/autoUpdate.js';
import { isNativeApp } from '../../src/lib/platform.js';

// A copy opened from the Home Screen updates itself when it comes back on screen (every color is saved).
// (Not in the iPhone/iPad app: its pages come with the app, and App Store updates bring new ones.)
if (import.meta.env.PROD && !isNativeApp) startAutoUpdate({ isBusy: () => false, reloadedKey: 'coloring.reloadedFor' });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
