import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './i18n';
import './ui/global.css';
import './ui/ui.css';
import './features/profiles/profiles.css';
import './features/parent/parent.css';
import './visuals/visuals.css';
import { App } from './app/App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
