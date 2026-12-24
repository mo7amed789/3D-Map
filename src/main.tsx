import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

// Register global quota & auth failure listeners before React mounts
// so Maps JavaScript API quota errors trigger the non-intrusive top banner.
(window as Window & { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const originalConsoleError = console.error;
console.error = (...args: unknown[]) => {
  originalConsoleError.apply(console, args);
  try {
    const message = args
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item instanceof Error) return item.message;
        try {
          return String(item);
        } catch {
          return '';
        }
      })
      .join(' ');
    if (message.includes('OverQuotaMapError') || message.includes('QuotaExceededError')) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  } catch {
    // Never allow quota-detection logging to crash the application.
  }
};

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
