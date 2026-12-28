import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initialLang, setLang } from '../../lib/i18n.js';
import { App } from './app';
import './theme.css';

// The language chosen on this device (data/preferences.ts), else English.
function savedLanguage() {
  try {
    return localStorage.getItem('vocab-lang');
  } catch {
    return null; // storage refused by the browser: the default language
  }
}

document.documentElement.lang = setLang(initialLang(savedLanguage()));

const root = document.getElementById('root');
if (!root) throw new Error('web/index.html has no #root');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
