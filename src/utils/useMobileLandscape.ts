import { useEffect, useState } from 'react';

export type LandscapePref = 'auto' | 'force-landscape' | 'force-portrait';

const STORAGE_LANDSCAPE_PREF = 'physicalive_landscape_pref_v1';

function loadPref(): LandscapePref {
  try {
    const raw = localStorage.getItem(STORAGE_LANDSCAPE_PREF);
    if (raw === 'auto' || raw === 'force-landscape' || raw === 'force-portrait') {
      return raw;
    }
  } catch {}
  return 'auto';
}

function detectShortLandscape(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window.innerWidth;
  const h = window.innerHeight;
  // Phone/compact tablet held horizontally: landscape orientation and short height
  return w > h && h <= 540 && w <= 1024;
}

export function useMobileLandscape() {
  const [pref, setPrefState] = useState<LandscapePref>(loadPref);
  const [detectedLandscape, setDetectedLandscape] = useState<boolean>(detectShortLandscape);

  useEffect(() => {
    const update = () => setDetectedLandscape(detectShortLandscape());
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  const setPref = (next: LandscapePref) => {
    setPrefState(next);
    try {
      localStorage.setItem(STORAGE_LANDSCAPE_PREF, next);
    } catch {}
  };

  const isMobileLandscape =
    pref === 'force-landscape'
      ? true
      : pref === 'force-portrait'
        ? false
        : detectedLandscape;

  return {
    isMobileLandscape,
    detectedLandscape,
    pref,
    setPref,
  };
}
