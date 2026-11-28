import { useCallback, useEffect, useRef, useState } from 'react';

export type HapticPattern = 'tap' | 'confirm' | 'listen' | 'error';

const HAPTIC_PATTERNS: Record<HapticPattern, number | number[]> = {
  tap: 12,
  confirm: [14, 35, 18],
  listen: [18, 25, 12],
  error: [30, 40, 30],
};

export function triggerHaptic(pattern: HapticPattern, enabled: boolean): void {
  if (!enabled) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(HAPTIC_PATTERNS[pattern]);
  } catch {
    // Ignore restricted vibration contexts
  }
}

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: string, listener: () => void) => void;
}

export function useWakeLock() {
  const [supported] = useState<boolean>(
    () => typeof navigator !== 'undefined' && 'wakeLock' in navigator
  );
  const [enabled, setEnabled] = useState<boolean>(false);
  const [active, setActive] = useState<boolean>(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  const acquire = useCallback(async () => {
    if (!supported) return false;
    try {
      const nav = navigator as unknown as {
        wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
      };
      if (!nav.wakeLock) return false;
      const sentinel = await nav.wakeLock.request('screen');
      sentinelRef.current = sentinel;
      setActive(true);
      sentinel.addEventListener?.('release', () => {
        setActive(false);
      });
      return true;
    } catch {
      setActive(false);
      return false;
    }
  }, [supported]);

  const release = useCallback(async () => {
    try {
      await sentinelRef.current?.release();
    } catch {
      // Ignore release errors
    } finally {
      sentinelRef.current = null;
      setActive(false);
    }
  }, []);

  const toggle = useCallback(async () => {
    if (enabled) {
      setEnabled(false);
      await release();
      return false;
    }
    setEnabled(true);
    const ok = await acquire();
    if (!ok) {
      setEnabled(false);
    }
    return ok;
  }, [enabled, acquire, release]);

  useEffect(() => {
    if (!enabled) return;
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void acquire();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [enabled, acquire]);

  useEffect(() => {
    return () => {
      void release();
    };
  }, [release]);

  return {
    supported,
    enabled,
    active,
    toggle,
  };
}
