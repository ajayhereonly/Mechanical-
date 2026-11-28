import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initOfflineManager } from './utils/offlineManager';
import { installGlobalAudioUnlock } from './utils/physicsAudio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FirebaseProvider } from './contexts/FirebaseContext';

// Initialize offline service worker registration & mobile audio gesture unlock on boot
initOfflineManager();
installGlobalAudioUnlock();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <FirebaseProvider>
      <App />
    </FirebaseProvider>
  </ErrorBoundary>
);
