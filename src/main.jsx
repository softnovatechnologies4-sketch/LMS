import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AppProvider } from './context/AppContext.jsx';
import { LangProvider } from './i18n/LangContext.jsx';

// Order matters: responsive.css overrides the dashboard styles; site.css styles the public pages.
import './styles/base.css';
import './styles/dashboard.css';
import './styles/polish.css';
import './styles/responsive.css';
import './styles/site.css';
import './styles/pages.css';
import './styles/dark.css'; // made by scripts/build-dark-css.mjs
import './styles/theme.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LangProvider>
        <AppProvider>
          <App />
        </AppProvider>
      </LangProvider>
    </BrowserRouter>
  </StrictMode>,
);
