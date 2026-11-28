import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

export interface OfflineStateSnapshot {
  swSupported: boolean;
  swRegistered: boolean;
  offlineReady: boolean;
  needRefresh: boolean;
  checking: boolean;
  cachedFileCount: number;
  cacheNames: string[];
  lastCheckedAt: number | null;
  error: string | null;
}

let state: OfflineStateSnapshot = {
  swSupported: typeof navigator !== 'undefined' && 'serviceWorker' in navigator,
  swRegistered: false,
  offlineReady: false,
  needRefresh: false,
  checking: false,
  cachedFileCount: 0,
  cacheNames: [],
  lastCheckedAt: null,
  error: null,
};

const listeners = new Set<() => void>();
let initialized = false;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let swRegistration: ServiceWorkerRegistration | null = null;

function emit() {
  listeners.forEach((fn) => fn());
}

function patch(next: Partial<OfflineStateSnapshot>) {
  state = { ...state, ...next };
  emit();
}

export async function auditOfflineCaches(): Promise<{ count: number; names: string[] }> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return { count: 0, names: [] };
  }
  try {
    const names = await window.caches.keys();
    let total = 0;
    for (const name of names) {
      const cache = await window.caches.open(name);
      const keys = await cache.keys();
      total += keys.length;
    }
    const swActive =
      'serviceWorker' in navigator &&
      Boolean(navigator.serviceWorker.controller || swRegistration?.active);

    patch({
      cachedFileCount: total,
      cacheNames: names,
      swRegistered: swActive || state.swRegistered,
      offlineReady: state.offlineReady || (swActive && total > 0),
      lastCheckedAt: Date.now(),
      error: null,
    });
    return { count: total, names };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Cache inspection unavailable';
    patch({ error: msg, lastCheckedAt: Date.now() });
    return { count: 0, names: [] };
  }
}

export function initOfflineManager() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  if (!('serviceWorker' in navigator)) {
    patch({ swSupported: false });
    return;
  }

  try {
    updateSWFn = registerSW({
      immediate: true,
      onRegisteredSW(_swUrl, registration) {
        swRegistration = registration ?? null;
        patch({ swRegistered: true, error: null });
        void auditOfflineCaches();
      },
      onOfflineReady() {
        patch({ offlineReady: true, swRegistered: true, error: null });
        void auditOfflineCaches();
      },
      onNeedRefresh() {
        patch({ needRefresh: true });
      },
      onRegisterError(err) {
        const msg = err instanceof Error ? err.message : String(err);
        patch({ error: msg });
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Service worker registration skipped';
    patch({ error: msg });
  }

  // Also check if an existing SW already controls this page
  navigator.serviceWorker.ready
    .then((reg) => {
      swRegistration = reg;
      patch({ swRegistered: true });
      return auditOfflineCaches();
    })
    .catch(() => {});
}

export async function refreshOfflineCache(): Promise<void> {
  patch({ checking: true, error: null });
  try {
    if ('serviceWorker' in navigator) {
      const reg = swRegistration ?? (await navigator.serviceWorker.getRegistration());
      if (reg) {
        swRegistration = reg;
        patch({ swRegistered: true });
        if (navigator.onLine) {
          await reg.update().catch(() => {});
        }
      }
    }

    // Proactively warm key core entry assets if online and cache API available
    if (typeof window !== 'undefined' && 'caches' in window && navigator.onLine) {
      try {
        const cache = await window.caches.open('physicalive-core-shell-v1');
        const coreUrls = ['/', '/index.html', '/pwa-192x192.png', '/pwa-512x512.png', '/icon.svg'];
        await Promise.all(
          coreUrls.map(async (url) => {
            try {
              const res = await fetch(url, { cache: 'reload' });
              if (res.ok) await cache.put(url, res);
            } catch {
              // Ignore individual offline fetch errors
            }
          })
        );
      } catch {
        // Ignore storage quota issues
      }
    }

    await auditOfflineCaches();
  } finally {
    patch({ checking: false });
  }
}

export async function applyAppUpdate(): Promise<void> {
  if (updateSWFn) {
    await updateSWFn(true);
  } else if (typeof window !== 'undefined') {
    window.location.reload();
  }
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function getSnapshot(): OfflineStateSnapshot {
  return state;
}

export function useOfflineManager(): OfflineStateSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
