import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider } from './context/AppContext';
import { ErrorProvider } from './context/ErrorContext';
import './index.css';

if ('serviceWorker' in navigator) {
  registerSW({ immediate: true });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ErrorProvider>
        <AppProvider>
          <App />
        </AppProvider>
      </ErrorProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
