import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './app/App';
import { initTheme } from './lib/theme';
import { installDebugCapture } from './lib/debugLog';
import './index.css';

initTheme();
installDebugCapture();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
